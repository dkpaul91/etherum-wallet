require('dotenv').config();
const Airbrake = require('airbrake-js');

export default class ErrorHandler {
    private airbrake: any;
    constructor(private showTime: any) {
        this.airbrake = new Airbrake({
            projectId: 197119,
            projectKey: '91ac806a188bb93450c9eaa26d48b535'
        });
    }

    public customError = (error: any) => {
        let currentTime: any = this.showTime(5.5);
        // let error_msg = currentTime + ' ' + error.message;
        let error_msg = `${process.env.ENVIRONMENT} ==> ${currentTime} ${error.message}`;
        console.error(error_msg);
        this.airbrake.notify(error_msg)
            .catch(console.error);
        console.trace(error);
    }
}