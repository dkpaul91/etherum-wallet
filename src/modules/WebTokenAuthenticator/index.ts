require('dotenv').config();

import * as jwt from 'jsonwebtoken';
import { configuration } from '../../app.config';

export default class WebTokenAuthenticator {

    constructor() {

    }

    public decryptData(req: any, res: any, next: any) {

        if (!req.header('Authorization')) {
            return res.status(401).send({ error: 'Invalid Data Provided' });
        }
        let decoded: any;
        try {
            decoded = jwt.verify(req.header('Authorization'), configuration.secret);
            Object.keys(decoded).forEach((key: any) => {
                req.query[key] = decoded[key];
            })
            // console.log(decoded);
            req.query.token = req.header('Authorization');
            // console.log(req.query);
            next();
        } catch (e) {
            console.log(e);
            return res.status(401).send({ error: 'Invalid Data Provided' });
        }

    }

    public encryptData = async (data: any) => {
        try {
            let token = jwt.sign(data, configuration.secret, { algorithm: 'HS256' })
            return token;
        } catch (e) {
            console.log(e);
        }
    }
}