require('dotenv').config();

import * as nodemailer from 'nodemailer';
// import * as Cron from 'cron';
import * as Cron from 'node-cron';
import axios from 'axios';

import FeeAccount from '../FeeAccount';
import { mailTemp } from './template';
import Transaction from '../Transaction';
import MotherWallet from '../MotherWallet';
import ContractMethods from '../ContractMethods';
import { configuration } from '../../app.config';
import UtilityModule from '../UtilityModule';

export default class FeeAccountManager {
    private balanceCheckerJob: any;
    private jobStatus: boolean;
    private notified: boolean;

    constructor(
        private feeAccount: FeeAccount,
        private transaction: Transaction,
        private motherWallet: MotherWallet,
        private contractMethods: ContractMethods,
        private databaseManager: any,
        private utilityModule: UtilityModule,
        private web3: any,
        private app: any
    ) {
        this.balanceCheckerJob = Cron.schedule('*/5 * * * * *', this.checkFeeBalance, false);
        this.jobStatus = false;
        this.notified = false;
    }

    public startFeeAccountMonitor = () => {
        (!this.jobStatus) && this.balanceCheckerJob.start();
        this.jobStatus = true;
    }

    public stopFeeAccountMonitor = () => {
        (this.jobStatus) && this.balanceCheckerJob.stop();
        this.jobStatus = false;
    }

    private checkFeeBalance = async () => {
        try {
            let feeAccountDetails = await this.feeAccount.getFeeAccount();

            if (feeAccountDetails) {
                if (parseInt(feeAccountDetails.feeAddress.minBalance) > parseInt(feeAccountDetails.balance) && !this.notified) {
                    this.sendNotificationMail(feeAccountDetails.feeAddress.address, parseInt(feeAccountDetails.balance) / (10 ** 18));
                    this.refillFeeAccount(feeAccountDetails, feeAccountDetails.feeAddress.refillAmount)
                    this.notified = true;
                } else if (parseInt(feeAccountDetails.feeAddress.minBalance) < parseInt(feeAccountDetails.balance)) {
                    this.notified = false;
                }
            }

        } catch (e) {
            this.app.globals.errorHandler.customError(e);
            this.notified = false;
        }
    }

    private sendNotificationMail = async (address: string, balance: number) => {
        let host: any = process.env.MAIL_HOST,
            port: any = process.env.MAIL_PORT;
        let transporter = nodemailer.createTransport({
            host: host,
            port: port,
            secure: true,
            auth: {
                user: process.env.EMAIL_HOST_USER,
                pass: process.env.EMAIL_HOST_PASSWORD
            }
        });
        const mailOptions = {
            from: process.env.DEFAULT_FROM_EMAIL, // sender address
            to: process.env.MAIL_ADMIN, // list of receivers
            subject: 'Low Balance in ETH Fee Account', // Subject line
            html: mailTemp(address, balance)
        };


        await new Promise((resolve: any, reject: any) => {
            transporter.sendMail(mailOptions, function (err, info) {
                if (err) {

                    reject(err);
                } else {

                    resolve(info);
                }
            });
        });
    }

    private refillFeeAccount = async (feeAccount: any, amount: string) => {
        try {

            let receiver = feeAccount.feeAddress.address;

            let wallet: any = await this.motherWallet.getWallet();

            if (!wallet) {
                return console.log('Wallet not found');
            }


            let symbol: any = 'ETH';
            let transferData: any,
                decimals: number,
                fee: any, value: string,
                expireTime: number,
                subTransactionFee: any;


            decimals = 18;

            if (parseInt(await this.web3.eth.getBalance(wallet.address)) < parseInt(amount)) {
                return console.log('Wallet balance too low')
            }

            expireTime = (Math.floor(Date.now() / 1000) + 3600);

            let messageHash = this.web3.utils.soliditySha3(
                'ETHER',
                receiver,
                amount,
                '0x00'
            );


            let response: any = await axios({
                method: 'post',
                url: configuration.coldWalletUrl + '/sign',
                data: {
                    data: messageHash
                }
            });

            let { data }: any = await this.contractMethods.sendEther(
                feeAccount.feeAddress.address,
                receiver,
                amount,
                '0x00',
                expireTime,
                response.data.signature
            )

            transferData = data;

            let transactionFee = await this.transaction.transactionFee(feeAccount.feeAddress.address, wallet.address, data, '0');

            fee = transactionFee;

            if ((parseInt(feeAccount.balance)) < parseFloat(fee.price) * 10 ** 18) {
                console.log('Fee account balance too low');
                return;
            }

            let transactionObj: any;

            transactionObj = await this.transaction.signTransaction(
                feeAccount.feeAddress.address,
                wallet.address,
                fee.gas,
                transferData,
                fee.gasPrice,
                '0',
                false
            );

            this.transaction.sendTransaction(transactionObj)
                .on('transactionHash', console.log)
                .on('receipt', async (receipt: any) => {
                    let block = await this.web3.eth.getBlock(receipt.blockNumber);
                    this.databaseManager.transaction.create({
                        from: wallet.address,
                        to: receiver,
                        value: amount,
                        txHash: receipt.transactionHash,
                        txFee: Math.round(this.utilityModule.scientificToDecimal(fee.gasPrice * receipt.gasUsed * 1e9)),
                        coin: symbol,
                        blockNumber: block.number,
                        type: 'send',
                        time: block.timestamp * 1000
                    })
                        .catch(console.log)
                })
                .on('error', (e: any) => this.app.globals.errorHandler.customError(e));

        } catch (e) {
            this.app.globals.errorHandler.customError(e);
        }
    }

}