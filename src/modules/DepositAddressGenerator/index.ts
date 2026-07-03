// import * as Cron from 'cron';
import * as Cron from 'node-cron';
import { configuration } from '../../app.config';
import ContractMethods from '../ContractMethods';
import Transaction from '../Transaction';
import FeeAccount from '../FeeAccount';
import MotherWallet from '../MotherWallet';
import TransactionQueue from '../TransactionQueue';


export default class DepositAddressGenerator {
    private addressGeneratorJob: any;
    private addressBuffer: number;
    private jobStatus: boolean;
    constructor(
        private contractMethods: ContractMethods,
        private transaction: Transaction,
        private feeAccount: FeeAccount,
        private motherWallet: MotherWallet,
        private databaseManager: any,
        private transactionQueue: TransactionQueue,
        private app: any
    ) {
        this.addressGeneratorJob = Cron.schedule('*/2 * * * * *', this.checkFreeAddress, false);
        this.addressBuffer = 0;
        this.jobStatus = false;
    }

    public startDepositAddressBuffer = () => {
        (!this.jobStatus) && this.addressGeneratorJob.start();
        this.jobStatus = true;
    }

    public stopDepositAddressBuffer = () => {
        (this.jobStatus) && this.addressGeneratorJob.stop();
        this.jobStatus = false;
        this.addressBuffer = 0;
    }

    private checkFreeAddress = async () => {
        let availableAddresses = await this.databaseManager.depositAddress.find({ inUse: false });
        let pendingTrans = await this.databaseManager.transactionQueue.find({
            "transactionMeta.table": "DepositAddress"
        });
        this.addressBuffer = pendingTrans.length;
        if (availableAddresses.length < configuration.maxFreeAddress && this.addressBuffer == 0) {
            let count = availableAddresses.length;
            while (count < configuration.maxFreeAddress) {
                await this.generateDepositAddress();
                count++;
            }
        }
    }

    private generateDepositAddress = async () => {
        try {
            let wallet: any = await this.motherWallet.getWallet();

            if (!wallet) {
                console.log('Mother Wallet not found');
                return;
            }
            let feeAccount = await this.feeAccount.getFeeAccount();
            if (!feeAccount) {
                console.log('Fee Account not found');
                return;
            }
            let { data }: any = await this.contractMethods.forwarderGenerate(feeAccount.feeAddress.address);
            // console.log(feeAccount);

            let transactionFee = await this.transaction.transactionFee(feeAccount.feeAddress.address, wallet.address, data, '0');

            let transactionObj = {
                from: feeAccount.feeAddress.address,
                to: wallet.address,
                gas: transactionFee.gas,
                data: data,
                gasPrice: undefined,
                value: '0'
            }

            await this.transactionQueue.signTransactionData(
                transactionObj,
                {
                    table: 'DepositAddress',
                    type: undefined
                },
                undefined
            )

            this.addressBuffer++;



        } catch (e) {
            this.app.globals.errorHandler.customError(e);
        }
    }
}