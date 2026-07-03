require('dotenv').config();

import * as mongoose from 'mongoose';

import DepositAddressModel from './models/depositAddress.model';
import DepositTransactionModel from './models/transaction.model';
import EthFeeAddressModel from './models/ethFeeAddress.model';
import ERC20TokenModel from './models/erc20Token.model';
import WalletModel from './models/wallet.model';
import WalletUpdateTransaction from './models/walletUpdateTrans.model';
import TransactionQueueModel from './models/transactionsQueue.model';

export default class DatabaseManager {
    public connection: mongoose.Connection;

    /**
     * Models
     */

    public depositAddress: DepositAddressModel | undefined;
    public transaction: DepositTransactionModel | undefined;
    public ethFeeAddress: EthFeeAddressModel | undefined;
    public erc20Token: ERC20TokenModel | undefined;
    public wallet: WalletModel | undefined;
    public walletUpdateTransaction: WalletUpdateTransaction | undefined;
    public transactionQueue: TransactionQueueModel | undefined;

    constructor() {
        const host: any = process.env.DB_HOST;
        const port: any = process.env.DB_PORT;
        const dbName: any = process.env.DB_NAME;
        this.connection = mongoose.createConnection(`mongodb://${host}:${port}/${dbName}`, { useNewUrlParser: true });
        this.connection.on('connected', () => {
            console.log('Connected to database');
        });
        this.connection.on('error', (err) => {
            console.log('Connection Error' + err);
        });
        this.modelSetup(this.connection);
    }

    private modelSetup = (DBConnection: any) => {
        this.depositAddress = new DepositAddressModel(DBConnection).DepositAddress;
        this.transaction = new DepositTransactionModel(DBConnection).Transaction;
        this.ethFeeAddress = new EthFeeAddressModel(DBConnection).EthFeeAddress;
        this.erc20Token = new ERC20TokenModel(DBConnection).ERC20Token;
        this.wallet = new WalletModel(DBConnection).Wallet;
        this.walletUpdateTransaction = new WalletUpdateTransaction(DBConnection).WalletUpdateTransaction;
        this.transactionQueue = new TransactionQueueModel(DBConnection).TransactionQueue;
    }
}