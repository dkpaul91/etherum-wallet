require('dotenv').config();

import * as fs from 'fs';
import Transaction from '../Transaction';

const solc = require('solc');

export default class MotherWallet {
    private web3: any;
    private assetPath: string;
    private wallet: object | undefined;

    constructor(web3Rpc: any, assetPath: string, private databaseManager: any, private transaction: Transaction) {
        this.web3 = web3Rpc;
        this.assetPath = assetPath;
    }

    public setWallet = async (from: any, coldWallet: string, hardwareWallet: Array<string>) => {
        if (this.wallet) {
            return true;
        } else {
            let wallets = await this.databaseManager.wallet.find();
            if (wallets.length === 1) {
                this.wallet = wallets[0];
                return true;
            }
            let contractObj = await this.deployContract(coldWallet, hardwareWallet);
            let transactionObj = await this.transaction.signTransaction(
                from.address,
                undefined,
                await this.transaction.calculateGas(from.address, undefined, contractObj.data, '0'),
                contractObj.data,
                undefined,
                '0',
                false
            );
            let checkBalance = await Promise.all([
                this.transaction.ethBalance(from.address),
                this.transaction.transactionFee(from.address, undefined, contractObj.data, '0')
            ]);
            // console.log((parseInt(checkBalance[0]) * 10 ** -18) < (checkBalance[1].price));
            if ((parseInt(checkBalance[0]) * 10 ** -18) < (checkBalance[1].price)) {
                return false;
            }
            this.transaction.sendTransaction(transactionObj)
                .on('transactionHash', console.log)
                .on('receipt', (receipt: any) => {
                    let walletModel = {
                        address: receipt.contractAddress,
                        abi: contractObj.abi,
                        feeAccount: from._id,
                        coldWallet: coldWallet,
                        hardwareWallet: hardwareWallet,
                        txHash: receipt.transactionHash
                    };
                    // console.log(walletModel);
                    this.databaseManager.wallet.create(walletModel)
                        .then((res: any) => {
                            this.wallet = res;
                            // console.log(res);
                        })
                        .catch(console.log);
                })
                .on('error', console.log);

            return true;
        }
    }

    public getWallet = async () => {
        if (this.wallet) {
            return this.wallet;
        } else {
            let wallets = await this.databaseManager.wallet.find();
            if (wallets.length === 0) {
                return undefined;
            }
            this.wallet = wallets[0];
            return this.wallet;
        }
    };

    public resetWallet = async (_id: any) => {
        this.wallet = undefined;
        await this.databaseManager.wallet
            .deleteOne({ _id });
    }

    private deployContract = async (coldWallet: string, hardwareWallet: Array<string>) => {
        let contractFiles = { 'WalletSimple.sol': fs.readFileSync(this.assetPath + '/WalletSimple.sol', 'utf8') };

        let output = solc.compile({ sources: contractFiles }, 1);

        let abi = output.contracts['WalletSimple.sol:WalletSimple'].interface;

        let bytecode = '0x' + output.contracts['WalletSimple.sol:WalletSimple'].bytecode;

        let data = await new this.web3.eth.Contract(JSON.parse(abi))
            .deploy({ data: bytecode, arguments: [coldWallet, hardwareWallet] })
            .encodeABI();

        return {
            data,
            abi
        }
    }

}