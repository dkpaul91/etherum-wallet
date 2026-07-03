import { Request, Response } from 'express';
import axios from 'axios';

import { configuration } from '../../../app.config';
// import FeeAccount from '../../../modules/FeeAccount';

const Big = require('big-js');

export default class WalletController {

    constructor() {
    }

    public initiateWallet = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let feeAccount = await expressApp.globals.feeAccount.getFeeAccount();
            if (!feeAccount) {
                return res.status(400).send({ ETH_exception: 'Fee Account not found' });
            }
            let motherWallet = await expressApp.globals.motherWallet.getWallet();
            if (!motherWallet) {
                return res.status(400).send({ ETH_exception: 'Mother Wallet not found' });
            }

            expressApp.globals.transactionMonitor.initiateETHDeposit();
            expressApp.globals.transactionMonitor.initiateERC20Deposit();
            expressApp.globals.transactionQueue.startTransactionJob();
            expressApp.globals.feeAccountManager.startFeeAccountMonitor();

            return res.json({ message: 'Wallet Initiated Successfully!' });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public createWallet = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let motherWallet = await expressApp.globals.motherWallet.getWallet();
            if (motherWallet) {
                console.log(motherWallet);
                return res.json({
                    walletAddress: motherWallet.address,
                    coldWallet: motherWallet.coldWallet,
                    hardwareWallet: motherWallet.hardwareWallet
                });
            }
            let feeAccount = await expressApp.globals.feeAccount.getFeeAccount();
            if (!feeAccount) {
                return res.status(400).send({ ETH_exception: 'Fee Account not found' });
            }
            let coldWallet = req.body.coldWallet,
                hardwareWallet = req.body.hardwareWallet;

            if (!await expressApp.globals.motherWallet.setWallet(
                feeAccount.feeAddress,
                coldWallet,
                hardwareWallet
            )) {
                return res.status(400).send({ ETH_exception: 'Error occured, please check fee account balance' });
            }
            motherWallet = await expressApp.globals.motherWallet.getWallet();
            if (motherWallet) {
                return res.json({
                    walletAddress: motherWallet.address,
                    coldWallet: motherWallet.coldWallet,
                    hardwareWallet: motherWallet.hardwareWallet
                });
            }
            return res.json({ message: 'Creation in progress' });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public resetWallet = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let motherWallet = await expressApp.globals.motherWallet.getWallet();
            if (!motherWallet) return res.status(400).send({ ETH_exception: 'No mother wallet to reset' });
            let feeAccount = await expressApp.globals.feeAccount.getFeeAccount();
            await expressApp.globals.motherWallet.resetWallet(motherWallet._id);
            await this.createWallet(req, res);
            let refreshWallet = setInterval(async () => {
                let newWallet = await expressApp.globals.motherWallet.getWallet();
                if (newWallet) {
                    clearInterval(refreshWallet);
                    let addresses = await expressApp.globals.databaseManager.depositAddress.find();
                    // addresses = addresses.map((x: any) => x.address);
                    await expressApp.globals.forwarderUpdate.updateDepositAddress(
                        motherWallet,
                        addresses,
                        feeAccount,
                        newWallet
                    );
                    let erc20List = await expressApp.globals.databaseManager.erc20Token.find();
                    let erc20Balances: any = [];
                    erc20List.forEach((token: any) => {
                        let contract = new expressApp.globals.web3.eth.Contract(token.abi, token.address);
                        erc20Balances.push(contract.methods.balanceOf(motherWallet.address).call());
                    });
                    erc20Balances = await Promise.all(erc20Balances);
                    let signatures: any = [];
                    let expireTime = (Math.floor(Date.now() / 1000) + 3600);
                    let value = '0';
                    let zeroBalSymbol: any = [];
                    erc20Balances.forEach((balance: any, index: number) => {
                        if (parseInt(balance) > 0) {
                            let messageHash = expressApp.globals.web3.utils.soliditySha3(
                                'TOKEN',
                                newWallet.address,
                                balance,
                                erc20List[index].address
                            );

                            // console.log(newWallet.address, balance, erc20List[index].address, messageHash, expireTime);

                            signatures.push(axios({
                                method: 'post',
                                url: configuration.coldWalletUrl + '/sign',
                                data: {
                                    data: messageHash
                                }
                            }));
                        } else zeroBalSymbol.push(erc20List[index].symbol);
                    });
                    zeroBalSymbol.forEach((coin: number) => {
                        let index = erc20List.findIndex((x: any) => x.symbol == coin);
                        erc20List.splice(index, 1);
                        erc20Balances.splice(index, 1);
                    });
                    signatures = await Promise.all(signatures);
                    let transferDataList: any = [];
                    signatures.forEach((response: any, index: number) => {
                        transferDataList.push(expressApp.globals.contractMethods.sendToken(
                            feeAccount.feeAddress.address,
                            newWallet.address,
                            erc20Balances[index],
                            expireTime,
                            response.data.signature,
                            erc20List[index].address
                        ));
                    });
                    transferDataList = await Promise.all(transferDataList);
                    transferDataList.forEach((transfer: any, index: number) => {
                        let transactionObj = {
                            from: feeAccount.feeAddress.address,
                            to: motherWallet.address,
                            gas: 500000,
                            data: transfer.data,
                            gasPrice: expressApp.globals.transaction.getGasPrice(),
                            value: expressApp.globals.web3.utils.toWei(value.toString(), 'ether')
                        };
                        expressApp.globals.transactionQueue.signTransactionData(
                            transactionObj,
                            {
                                table: 'Transaction',
                                type: 'send'
                            },
                            {
                                withdrawalId: null,
                                coin: erc20List[index].symbol,
                                userId: null,
                                decimals: erc20List[index].decimals,
                                forwarder: undefined,
                                receiver: newWallet.address,
                                amount: Big(erc20Balances[index]).div(10 ** erc20List[index].decimals).toFixed(),
                                totalAmount: erc20Balances[index],
                                subTransactionFee: undefined
                            }
                        );
                    });

                    let ethBalance = await expressApp.globals.web3.eth.getBalance(motherWallet.address);
                    if (parseInt(ethBalance) > 0) {
                        let decimals = 18;
                        let forwarder = await expressApp.globals.transaction.generateAccount();
                        let subTransactionFee = await expressApp.globals.transaction.transactionFee(
                            forwarder,
                            newWallet.address,
                            '0x00',
                            ethBalance
                        );

                        let totalAmount = Big(ethBalance).div(10 ** decimals).plus(subTransactionFee.price).toFixed();
                        value = subTransactionFee.price.toString();

                        // totalAmount = Math.floor(expressApp.globals.utilityModule.scientificToDecimal(totalAmount * (10 ** 3) * (10 ** (decimals - 3))).toString());
                        totalAmount = Big(totalAmount).times(10 ** decimals).toFixed()

                        expireTime = (Math.floor(Date.now() / 1000) + 3600);

                        let messageHash = expressApp.globals.web3.utils.soliditySha3(
                            'ETHER',
                            forwarder,
                            totalAmount,
                            '0x00'
                        );


                        let response: any = await axios({
                            method: 'post',
                            url: configuration.coldWalletUrl + '/sign',
                            data: {
                                data: messageHash
                            }
                        });

                        let { data }: any = await expressApp.globals.contractMethods.sendEther(
                            feeAccount.feeAddress.address,
                            forwarder,
                            totalAmount,
                            '0x00',
                            expireTime,
                            response.data.signature
                        )

                        let transferData = data;
                        // console.log(messageHash, data, forwarder, totalAmount, expireTime);

                        let transactionFee = await expressApp.globals.transaction.transactionFee(
                            feeAccount.feeAddress.address,
                            motherWallet.address,
                            data,
                            Big(value).times(10 ** decimals).toFixed()
                        );

                        let fee = transactionFee;

                        fee.price = Big(fee.price).plus(subTransactionFee.price).toFixed();

                        let transactionObj = {
                            from: feeAccount.feeAddress.address,
                            to: motherWallet.address,
                            gas: fee.gas,
                            data: transferData,
                            gasPrice: fee.gasPrice,
                            value: expressApp.globals.web3.utils.toWei(value.toString(), 'ether')
                        }

                        await expressApp.globals.transactionQueue.signTransactionData(
                            transactionObj,
                            {
                                table: 'Transaction',
                                type: 'send'
                            },
                            {
                                withdrawalId: req.body.withdrawal_id,
                                coin: 'ETH',
                                userId: null,
                                decimals,
                                forwarder,
                                receiver: newWallet.address,
                                amount: ethBalance / (10 ** decimals),
                                totalFee: Big(fee.price).times(10 ** decimals).toFixed(),
                                totalAmount,
                                subTransactionFee
                            }
                        );
                    }
                    expressApp.globals.contractMethods.resetContract();
                }
            }, 15000);
            // return res.json({ motherWallet: 'Mother wallet reset successful!' });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public createFeeAccount = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let feeAccount = await expressApp.globals.feeAccount.getFeeAccount();
            if (feeAccount) {
                console.log(feeAccount);
                return res.json(feeAccount);
            }
            await expressApp.globals.feeAccount.setFeeAccount(
                req.body.min_balance,
                req.body.refill_amount
            );
            feeAccount = await expressApp.globals.feeAccount.getFeeAccount();
            console.log(feeAccount);
            return res.json(feeAccount);
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public balance = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;

            let wallet = await expressApp.globals.motherWallet.getWallet();

            if (!wallet) {
                return res.status(400).send({ error: 'Wallet not found' });
            }

            let symbol: any = req.params.coin;
            let decimals: number,
                balance: any;
            if (symbol !== 'ETH') {
                let tokens = await expressApp.globals.databaseManager.erc20Token
                    .find({ symbol: symbol });

                if (tokens.length < 1) {
                    return res.status(400).send({ error: 'Coin not found' });
                }
                decimals = tokens[0].decimals;
                let contractAddress = tokens[0].address;

                let token = new expressApp.globals.web3.eth.Contract(tokens[0].abi, contractAddress);
                balance = await token.methods.balanceOf(wallet.address).call();
                balance = Big(balance).div(10 ** decimals).toFixed();
            } else {
                decimals = 18;

                balance = await expressApp.globals.web3.eth.getBalance(wallet.address);
                balance = Big(balance).div(10 ** decimals).toFixed();
            }

            return res.json({
                coin: symbol,
                address: wallet.address,
                block_chain_balance: balance
            });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public transactions = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;

            let symbol: any = req.params.coin;
            let decimals: any;

            let query: any = {};
            query.coin = symbol;
            (
                (req.query.transaction_type == 'send' || req.query.transaction_type == 'receive')
            ) && (query.type = req.query.transaction_type);

            let limit = req.query.limit ? parseInt(req.query.limit) : 0;
            let page = req.query.page ? ((req.query.page - 1) * limit) : 0;

            if (symbol !== 'ETH') {
                let tokens = await expressApp.globals.databaseManager.erc20Token
                    .find({ symbol: symbol });

                if (tokens.length < 1) {
                    return res.status(400).send({ error: 'Coin not found' });
                }
                decimals = tokens[0].decimals;
            } else {
                decimals = 18;
            }

            let transactionList = await expressApp.globals.databaseManager.transaction
                .find(query).sort({ time: -1 }).skip(page).limit(limit);

            transactionList = transactionList.map((deposit: any) => {
                return {
                    value: Big(deposit.value).div(10 ** decimals).toFixed(),
                    to: deposit.to,
                    from: deposit.from,
                    txHash: deposit.txHash,
                    time: deposit.time,
                    transaction_type: deposit.type,
                    blockNumber: deposit.blockNumber,
                    txFee: (deposit.txFee) ? Big(deposit.txFee).div(10 ** 18).toFixed() : null
                }
            });

            return res.json({
                coin: symbol,
                response: transactionList
            });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public coldWalletUpdateData = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;

            let messageHash = expressApp.globals.web3.utils
                .soliditySha3('Signer Update');
            return res.json({
                messageHash
            });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public updateColdWallet = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;

            let wallet = await expressApp.globals.motherWallet.getWallet();

            if (!wallet) {
                return res.status(400).send({ error: 'Wallet not found' });
            }

            let feeAccount = await expressApp.globals.feeAccount.getFeeAccount();
            if (!feeAccount) {
                return res.status(400).send({ error: 'Fee Address not found' });
            }

            let messageHash: string = req.body.messageHash;
            let signature: string = req.body.signature;

            console.log(messageHash, signature);

            // let recovered = expressApp.globals.web3.eth.accounts.recover('Signer Update', signature);
            // console.log('recovered ===>>>>>', recovered);

            let response: any = await axios.get(configuration.coldWalletUrl + '/reset');
            console.log(response.data);

            let { data }: any = await expressApp.globals.contractMethods.updateColdWallet(
                feeAccount.feeAddress.address,
                response.data.address,
                signature
            );

            // let transactionFee = await expressApp.globals.transaction.transactionFee(feeAccount.feeAddress.address, wallet.address, data);

            // if ((parseInt(feeAccount.balance)) < parseFloat(transactionFee.price) * 10 ** 18) {
            //     console.log('Fee account balance too low');
            //     return;
            // }


            let transactionObj = {
                from: feeAccount.feeAddress.address,
                to: wallet.address,
                gas: 500000,
                data: data,
                gasPrice: undefined,
                value: '0'
            }

            await expressApp.globals.transactionQueue.signTransactionData(
                transactionObj,
                {
                    table: 'WalletUpdate',
                    type: 'coldWalletUpdate'
                },
                {
                    address: response.data.address
                }
            );

            res.json({
                message: 'Cold Wallet update initiated successfully'
            });


        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public hardwareWalletUpdateData = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;

            let messageHash = expressApp.globals.web3.utils
                .soliditySha3('Hardware wallet Update');
            return res.json({
                messageHash
            });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public updateHardwareWallet = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let address: string = expressApp.globals.web3.utils.toChecksumAddress(req.body.address);

            let wallet = await expressApp.globals.motherWallet.getWallet();

            if (!wallet) {
                return res.status(400).send({ error: 'Wallet not found' });
            }

            let feeAccount = await expressApp.globals.feeAccount.getFeeAccount();
            if (!feeAccount) {
                return res.status(400).send({ error: 'Fee Address not found' });
            }

            let messageHash: string = req.body.messageHash;
            let signature: string = req.body.signature;

            console.log(messageHash, signature);

            let recovered = expressApp.globals.web3.eth.accounts.recover(messageHash, signature);
            // console.log('recovered ===>>>>>', recovered);


            let { data }: any = await expressApp.globals.contractMethods.updateHardwareWallet(
                feeAccount.feeAddress.address,
                address,
                signature
            );

            // let transactionFee = await expressApp.globals.transaction.transactionFee(feeAccount.feeAddress.address, wallet.address, data);

            // if ((parseInt(feeAccount.balance)) < parseFloat(transactionFee.price) * 10 ** 18) {
            //     console.log('Fee account balance too low');
            //     return;
            // }


            let transactionObj = {
                from: feeAccount.feeAddress.address,
                to: wallet.address,
                gas: 500000,
                data: data,
                gasPrice: undefined,
                value: '0'
            }

            await expressApp.globals.transactionQueue.signTransactionData(
                transactionObj,
                {
                    table: 'WalletUpdate',
                    type: 'hardwareWalletUpdate'
                },
                {
                    address,
                    recovered
                }
            );

            res.json({
                message: 'Cold Wallet update initiated successfully'
            });

        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }
}