import * as mongoose from 'mongoose';

export default class TransactionQueueModel {
    public TransactionQueue: any;

    constructor(DBConnection: any) {
        const TransactionQueueSchema = new mongoose.Schema({
            transactionData: {
                type: Object,
                required: true
            },
            transactionMeta: {
                type: Object,
                required: true
            },
            additionData: {
                type: Object
            },
            transactionHash: {
                type: String,
                default: null
            },
            status: {
                type: String,
                enum: ['pending', 'failed'],
                default: 'pending'
            }
        });
        this.TransactionQueue = DBConnection.model('TransactionQueue', TransactionQueueSchema);
    }
}

