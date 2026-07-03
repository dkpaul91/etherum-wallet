import * as mongoose from 'mongoose';

export default class DepositAddressModel {
    public DepositAddress: any;

    constructor(DBConnection: any) {
        const DepositAddressSchema = new mongoose.Schema({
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
            inUse: {
                type: Boolean,
                default: false
            },
            userId: {
                type: Number,
                default: null
            }
        });

        this.DepositAddress = DBConnection.model('DepositAddress', DepositAddressSchema);
    }
}
