require('dotenv').config();
/**
 * include 'http' module
 */
import * as http from 'http';
/**
 * include 'https' module
 */
import * as https from 'https';
/**
 * include 'debug' module
 */
import * as debug from 'debug';
/**
 * include 'fs' module
 */
import * as fs from 'fs';
/**
 * include 'app' from 'server' module
 */
import app from '../server';
/**
 * @static nodeport: Get port value from .env
 */
const nodePort: any = process.env.PORT;
/**
 * Normalize port
 */
const port: string | number | false = normalizePort(nodePort);
/**
 * Pass port to app server
 */
app.set('port', port);

/**
 * Pass the 'app' into the http server
 * @param {any} value from 'server'
 */
let server: http.Server = http.createServer(app);

/**
 * HTTPS Code
 */

// var options = {
//     key: fs.readFileSync('./ssl/key.pem'),
//     cert: fs.readFileSync('./ssl/cert.pem')
// };

// var server = https.createServer(options, app);

/**
 * Normalize port value from .env
 * @param val {string}
 * @returns {string | number | false} normalized port
 */
function normalizePort(val: string): string | number | false {
    let port = parseInt(val, 10);

    if (isNaN(port)) {
        // named pipe
        return val;
    }

    if (port >= 0) {
        // port number
        return port;
    }

    return false;
}

/**
 * Handle error during server creation
 * @param error {any}
 */

function onError(error: any) {
    if (error.syscall !== 'listen') {
        throw error;
    }

    var bind = typeof port === 'string'
        ? 'Pipe ' + port
        : 'Port ' + port;

    // handle specific listen errors with friendly messages
    switch (error.code) {
        case 'EACCES':
            console.error(bind + ' requires elevated privileges');
            process.exit(1);
            break;
        case 'EADDRINUSE':
            console.error(bind + ' is already in use');
            process.exit(1);
            break;
        default:
            throw error;
    }
}

/**
 * On Listening
 */
function onListening() {
    let addr = server.address();
    let bind = typeof addr === 'string'
        ? 'pipe ' + addr
        : 'port ' + addr.port;
    debug('Listening on ' + bind);
    console.log('Server started on port', port);
}

/**
 * Task List config definitions
 */
const tasks: any = {
    /**
     * Start webserver api services
     */
    webServerStart: () => {
        // Listen on the specified port
        server.listen(port);
        server.on('error', onError);
        server.on('listening', onListening);
        return true;
    },
    /**
     * Stop webserver api services
     */
    webServerStop: () => {
        return new Promise((resolve, reject) => {
            if (app.globals.db) {
                app.globals.db.close();
            }

            server.close();
            resolve(app);
        });
    }
};

/**
 * IEFI to launch server if valid agruments are encountered during server launch
 */
(function () {
    let cliArgs = require('minimist')(process.argv.slice(2));
    if (cliArgs.hasOwnProperty('start') && tasks.hasOwnProperty(cliArgs.start)) {
        return tasks[cliArgs.start]();
    } else {
        console.log('unknown cli arguments');
    }
})();