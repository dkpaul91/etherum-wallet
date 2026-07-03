import * as express from 'express';
import * as logger from 'morgan';
import * as bodyParser from 'body-parser';
import axios from 'axios';

import Controller from './controller';

class Server {
    public app: any;

    constructor() {
        this.app = express();
        this.middleware();
    }

    private middleware() {
        require('./setup')(this.app);
        this.app.use((req: any, res: any, next: any) => {
            res.header("Access-Control-Allow-Origin", "*");
            res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE');
            res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
            next();
        });
        this.app.use(bodyParser.json());
        // this.app.use(logger(function (tokens, req, res) {
        //     return chalk.blue(tokens.method(req, res))
        //         + ' ' + chalk.green(tokens.url(req, res))
        //         + ' ' + chalk.red(tokens['response-time'](req, res))
        //     })
        // )
        logger.token('date', (req, res, tz) => {
            return this.app.globals.calcTime(5.5);
        });

        logger.format('myformat', '[:date[Asia/Kolkata]] ":method :url" :status :res[content-length] - :response-time ms');
        this.app.use(logger('myformat'));
        //this.app.use(logger('dev'));
        this.app.use(this.app.globals.webTokenAuthenticator.decryptData);
        this.app.use('/api/wallet', new Controller().router);

        this.app.globals.webTokenAuthenticator.encryptData({ user_id: 0 })
            .then((token: string) => {
                setTimeout(() => {
                    this.initiateWallet(token);
                    this.initiateAddressBuffer(token);
                }, 10000);
            });
    }

    private initiateWallet = (token: string) => {
        axios({
            method: 'post',
            headers: { 'Authorization': token },
            url: 'http://localhost:8090/api/wallet/initiate_wallet/'
        })
            .then(function (response) {
                console.log(response.data);
            })
            .catch(function (error) {
                console.log(error.data);
            });
    }

    private initiateAddressBuffer = (token: string) => {
        axios({
            method: 'post',
            headers: { 'Authorization': token },
            url: 'http://localhost:8090/api/wallet/start_address_buffer/'
        })
            .then(function (response) {
                console.log(response.data);
            })
            .catch(function (error) {
                console.log(error.data);
            });
    }

}

export default new Server().app;