import * as mongoose from 'mongoose';

export default class TransactionModel {
    public Transaction: any;

    constructor(DBConnection: any) {
        const TransactionSchema = new mongoose.Schema({
            coin: {
                type: String,
                required: true,
                default: 'ETH',
                index: true
            },
            txHash: {
                type: String,
                required: true
            },
            txFee: {
                type: String,
                default: null
            },
            from: {
                type: String,
                required: true,
                index: true
            },
            to: {
                type: String,
                required: true,
                index: true
            },
            forwarder: {
                type: String,
                default: null
            },
            forwardHash: {
                type: String,
                default: null
            },
            value: {
                type: String,
                required: true
            },
            type: {
                type: String,
                enum: ['receive', 'send'],
                required: true,
                index: true
            },
            time: {
                type: Date,
                required: true
            },
            blockNumber: {
                type: Number,
                required: true
            }
        });
        TransactionSchema.index({ from: 1, to: 1 });
        TransactionSchema.index({ time: -1 });
        this.Transaction = DBConnection.model('Transaction', TransactionSchema);
    }
}
