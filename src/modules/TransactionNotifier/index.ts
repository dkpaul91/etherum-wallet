import axios from 'axios';
import { configuration } from '../../app.config';
import WebTokenAuthenticator from '../WebTokenAuthenticator';

export default class TransactionNotifier {
    constructor(private authenticator: WebTokenAuthenticator, private app: any) { }

    public depositNotify = async (
        from: string,
        to: string,
        value: string,
        hash: string,
        coin: string,
        decimals: number,
        time: any,
        userId: number
    ) => {
        let token = await this.authenticator.encryptData({ user_id: userId });
        // console.log(token);
        axios({
            method: 'post',
            headers: { 'Authorization': token },
            url: configuration.proassetzBackend + '/api/v1/all-coin-deposit-webhook/',
            data: {
                transaction_id: hash,
                amount: parseInt(value) / (10 ** decimals),
                receiver_address: to,
                from_address: from,
                transaction_time: parseInt(time) / 1000,
                coin: coin
            }
        })
            .then((response) => {
                console.log(response.data);
            })
            .catch((e) => {
                // console.log(e);
                this.app.globals.errorHandler.customError(
                    e.response ? e.response.data : e
                );
            });
    }

    public withdrawNotify = async (
        to: string,
        value: string,
        coin: string,
        hash: string,
        withdrawalId: number,
        userId: number,
        status: boolean
    ) => {
        let token = await this.authenticator.encryptData({ user_id: userId });
        // console.log(token);
        axios({
            method: 'post',
            headers: { 'Authorization': token },
            url: `${configuration.proassetzBackend}/api/v1/wallet-ethereum-webhook/`,
            data: {
                transaction_id: hash,
                toAddress: to,
                amount: value,
                withdrawal_id: withdrawalId,
                token: token,
                status: status
            }
        })
            .then(function (response) {
                console.log(response.data);
            })
            .catch((e) => {
                // console.log(e);
                this.app.globals.errorHandler.customError(
                    e.response ? e.response.data : e
                );
            });
    }
}