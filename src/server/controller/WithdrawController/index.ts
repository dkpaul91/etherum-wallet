import { Request, Response } from 'express';
import axios from 'axios';

const Big = require('big-js');

import { configuration } from '../../../app.config';

export default class WithdrawController {
    constructor() { }

    public withdrawFund = async (req: Request, res: Response) => {
        try {
            console.log(Big);
            let expressApp: any = req.app;

            let receiver = expressApp.globals.web3.utils.toChecksumAddress(req.body.receiver_address);
            let amount = (req.body.withdrawal_amount).toString();

            let wallet = await expressApp.globals.motherWallet.getWallet();

            if (!wallet) {
                return res.status(400).send({ error: 'Wallet not found' });
            }

            let feeAccount = await expressApp.globals.feeAccount.getFeeAccount();
            if (!feeAccount) {
                return res.status(400).send({ error: 'Fee Address not found' });
            }

            let symbol: any = req.params.coin;
            let transferData: any,
                decimals: number,
                fee: any, value: string,
                expireTime: number,
                forwarder: any,
                subTransactionFee: any,
                totalAmount: any;

            if (symbol !== 'ETH') {
                let tokens = await expressApp.globals.databaseManager.erc20Token
                    .find({ symbol: symbol });

                if (tokens.length < 1) {
                    return res.status(400).send({ error: 'Coin not found' });
                }
                decimals = tokens[0].decimals;
                let contractAddress = tokens[0].address;

                // totalAmount = expressApp.globals.utilityModule.scientificToDecimal(amount * (10 ** 3) * (10 ** (decimals - 3))).toString();
                totalAmount = Big(amount).times(10 ** decimals).toFixed()

                let token = new expressApp.globals.web3.eth.Contract(tokens[0].abi, contractAddress);

                if (parseInt(await token.methods.balanceOf(wallet.address).call()) < parseInt(totalAmount)) {
                    return res.status(400).send({ error: 'Wallet balance too low' })
                }

                expireTime = (Math.floor(Date.now() / 1000) + 3600);
                value = '0';

                let messageHash = expressApp.globals.web3.utils.soliditySha3(
                    'TOKEN',
                    receiver,
                    totalAmount,
                    contractAddress
                );


                // console.log('Some data', receiver, totalAmount, contractAddress, expireTime);

                let response: any = await axios({
                    method: 'post',
                    url: configuration.coldWalletUrl + '/sign',
                    data: {
                        data: messageHash
                    }
                });

                let { data }: any = await expressApp.globals.contractMethods.sendToken(
                    feeAccount.feeAddress.address,
                    receiver,
                    totalAmount,
                    expireTime,
                    response.data.signature,
                    contractAddress
                )

                transferData = data;

                let transactionFee: any = {};

                transactionFee.gasPrice = expressApp.globals.transaction.getGasPrice();
                transactionFee.gas = 500000;

                fee = transactionFee;
            } else {
                decimals = 18;
                forwarder = await expressApp.globals.transaction.generateAccount();
                subTransactionFee = await expressApp.globals.transaction.transactionFee(
                    forwarder,
                    receiver,
                    '0x00',
                    expressApp.globals.web3.utils.toWei(amount, 'ether')
                );

                totalAmount = Big(amount).plus(subTransactionFee.price).toFixed();
                value = subTransactionFee.price.toString();

                // totalAmount = Math.floor(expressApp.globals.utilityModule.scientificToDecimal(totalAmount * (10 ** 3) * (10 ** (decimals - 3))).toString());
                totalAmount = Big(totalAmount).times(10 ** decimals).toFixed()

                if (parseInt(await expressApp.globals.web3.eth.getBalance(wallet.address)) < parseInt(Big(amount).times(10 ** decimals).toFixed())) {
                    return res.status(400).send({ error: 'Wallet balance too low' })
                }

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

                transferData = data;

                let transactionFee = await expressApp.globals.transaction.transactionFee(
                    feeAccount.feeAddress.address,
                    wallet.address,
                    data,
                    Big(value).times(10 ** decimals).toFixed()
                    // '0'
                );

                fee = transactionFee;

                // fee.price = (parseFloat(fee.price) + parseFloat(subTransactionFee.price)).toString();
                fee.price = Big(fee.price).plus(subTransactionFee.price).toFixed();
            }

            let transactionObj = {
                from: feeAccount.feeAddress.address,
                to: wallet.address,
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
                    coin: symbol,
                    userId: req.query.userId,
                    decimals,
                    forwarder,
                    receiver,
                    amount,
                    totalAmount,
                    totalFee: fee.price ? Big(fee.price).times(10 ** decimals).toFixed() : undefined,
                    subTransactionFee
                }
            );

            res.json({
                txid: null,
                message: 'Transaction has been initiated successfully'
            });

        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message })
        }
    }

}