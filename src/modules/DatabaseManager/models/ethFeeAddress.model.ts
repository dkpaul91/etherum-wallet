import * as mongoose from 'mongoose';

export default class EthFeeAddressModel {
    public EthFeeAddress: any;

    constructor(DBConnection: any) {
        const EthFeeAddressSchema = new mongoose.Schema({
            address: {
                type: String,
                required: true
            },
            minBalance: {
                type: String,
                required: true,
                default: '1000000000000000000'
            },
            refillAmount: {
                type: String,
                required: true
            }
        });

        this.EthFeeAddress = DBConnection.model('EthFeeAddress', EthFeeAddressSchema);
    }
}
