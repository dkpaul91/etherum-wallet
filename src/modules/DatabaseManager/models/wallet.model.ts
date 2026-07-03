import * as mongoose from 'mongoose';

export default class WalletModel {
    public Wallet: any;

    constructor(DBConnection: any) {
        const WalletSchema = new mongoose.Schema({
            address: {
                type: String,
                required: true
            },
            abi: {
                type: Array,
                required: true
            },
            feeAccount: {
                type: mongoose.Schema.Types.ObjectId,
                required: true
            },
            coldWallet: {
                type: String,
                required: true
            },
            hardwareWallet: {
                type: Array,
                required: true
            },
            txHash: {
                type: String,
                required: true
            }
        });
        this.Wallet = DBConnection.model('Wallet', WalletSchema);
    }
}

