require('dotenv').config();

// import * as Cron from 'cron';
import * as Cron from 'node-cron';
import axios from 'axios';

export default class GasPrice {
    public currentGasPrice: string | undefined;
    private gasPriceUpdater: any;
    constructor() {
        this.currentGasPrice = '10';
        this.gasPriceUpdater = Cron.schedule('*/10 * * * * *', this.getCurrentGasPrices);
    }

    private getCurrentGasPrices = async () => {
        try {
            let self = this,
                transactionPriority: any = process.env.TRANSACTION_PRIORITY;
            let response: any = await axios.get('https://ethgasstation.info/json/ethgasAPI.json');
            let prices: any = {
                low: response.data.safeLow / 10,
                medium: response.data.average / 10,
                high: response.data.fast / 10
            }
            this.currentGasPrice = prices[transactionPriority];
            // console.log(this.currentGasPrice);
        } catch (e) {
            // console.log('gas station error =>>>>>>', e.message);
        }
    }

}