import * as mongoose from 'mongoose';

const abi = require('human-standard-token-abi');

export default class ERC20TokenModel {
    public ERC20Token: any;

    constructor(DBConnection: any) {
        const ERC20TokenSchema = new mongoose.Schema({
            address: {
                type: String,
                required: true,
                ubique: true
            },
            symbol: {
                type: String,
                required: true,
                index: true
            },
            decimals: {
                type: Number,
                required: true
            },
            blockNumber: {
                type: Number,
                required: true
            },
            minimumDeposit: {
                type: Number,
                default: 0
            },
            abi: {
                type: Object,
                required: true,
                default: abi
            }
        });
        this.ERC20Token = DBConnection.model('ERC20Token', ERC20TokenSchema);
    }
}
