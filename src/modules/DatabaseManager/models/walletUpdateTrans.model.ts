import * as mongoose from 'mongoose';

export default class WalletUpdateTransaction {
    public WalletUpdateTransaction: any;
    
    constructor(DBConnection: any) {
        const WalletUpdateTransactionSchema = new mongoose.Schema({
            address: {
                type: String,
                required: true,
                unique: true
            },
            motherWallet: {
                type: mongoose.Schema.Types.ObjectId,
                required: true
            },
            txHash: {
                type: String,
                unique: true,
                require: true
            },
            txFee: {
                type: String,
                required: true
            },
            time: {
                type: Date,
                required: true
            },
            blockNumber: {
                type: Number,
                required: true
            },
            type: {
                type: String,
                enum: ['coldWalletUpdate', 'hardwareWalletUpdate', 'forwarderUpdate'],
                required: true
            }
        });

        this.WalletUpdateTransaction = DBConnection.model('WalletUpdateTransaction', WalletUpdateTransactionSchema);
    }
}
