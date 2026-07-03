require('dotenv').config();

import publicNonce from './Nonce';
import GasPrice from './GasPrice';

export default class Transaction {
    private web3: any;
    private gasPrice: any;

    constructor(web3Rpc: any, private utility: any) {
        this.web3 = web3Rpc;
        this.gasPrice = new GasPrice();
    }

    public signTransaction = async (
        from: string,
        to: string | undefined,
        gas: any,
        data: string,
        gasPrice: any,
        value: string,
        regularTransaction: boolean
    ) => {

        if (!gasPrice) {
            gasPrice = this.gasPrice.currentGasPrice;
            // console.log(gasPrice);
        }

        gasPrice = this.web3.utils.toWei(gasPrice.toString(), 'gwei');

        let nonce: any;

        if (regularTransaction || !publicNonce.getNonce()) {
            nonce = await this.web3.eth.getTransactionCount(from);
        } else if (!regularTransaction) {
            !publicNonce.getNonce() && publicNonce.setNonce(nonce);
            nonce = publicNonce.getNonce();
        }

        let txObject: any = {
            nonce,
            from,
            gas,
            gasPrice,
            value,
            data
        }

        to && (txObject.to = to);
        // console.log(txObject);

        let signedTransaction: any = await this.web3.eth.personal.signTransaction(txObject, process.env.WALLET_PASSPHRASE);

        signedTransaction.gasPrice = parseInt(gasPrice) / 1e9;

        (!regularTransaction) && publicNonce.setNonce(nonce + 1);

        return signedTransaction;
    }

    public generateAccount = () => {
        let passphrase: any = process.env.WALLET_PASSPHRASE;
        return this.web3.eth.personal.newAccount(passphrase);
    }

    public sendTransaction = (signedTransaction: any) => {
        return this.web3.eth.sendSignedTransaction(signedTransaction.raw);
    }

    public calculateGas = (from: string, to: string | undefined, data: string, value: string | undefined) => {
        let txObject: any = {
            from, data
        }

        to && (txObject.to = to);
        value && (txObject.value = value);
        // console.log(txObject);

        return this.web3.eth.estimateGas(txObject);
    }

    public ethBalance = (address: string) => {
        return this.web3.eth.getBalance(address);
    }

    public getGasPrice = () => {
        return this.gasPrice.currentGasPrice;
    }

    public transactionFee = (from: string, to: string | undefined, data: string, value: string | undefined) => {
        return this.calculateGas(from, to, data, value)
            .then((gas: any) => {
                let gasPrice = this.gasPrice.currentGasPrice;
                // console.log(gasPrice);
                return {
                    price: this.utility.precisionRound(gasPrice * (10 ** -9) * gas, 18),
                    gasPrice: gasPrice,
                    gas
                };
            })
    }

}