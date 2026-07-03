export const mailTemp = function (address: string, balance: number) {

    return `
    <table style="width:100%">
    <tbody><tr>


        <td bgcolor="#f5f5f5" style="padding:50px 0">
            <div style="padding:15px;max-width:600px;margin:0 auto;display:block;border-radius:0px;padding:0px">
                <table style="width:100%">
                    <tbody><tr>
                        <td>
                            <div>
                                <table width="100%">
                                    <tbody><tr>
                                        <td rowspan="2" style="text-align:center;padding:10px;background:none">
                                            <img style="margin:auto;display:block;width:190px;padding:8px" src="https://ci4.googleusercontent.com/proxy/jm-EFYmzPpGMryY7Gy2E-rGFNMgtROraBXJSgrxHE0O7PHzEk1dI8eqWDziPwIMZNa6vTf3Hh0iZH_N9MpHB9FnFRtDFJAP7-gCBoc37t1HJwU49wCWrGdWncc5GYQeTHQXSsvO9s_wIwcw=s0-d-e1-ft#https://s3.ap-south-1.amazonaws.com/proassetz-static-content/proassetz_beta_black.png" alt="logo1" class="CToWUd">
                                        </td>
                                    </tr>
                                </tbody></table>
                            </div>
                        </td>
                    </tr>
                </tbody></table>

                


                <table style="padding:10px;width:100%;font-size:16px;background:#fff;line-height:26px;color:#606060!important">

                    <tbody><tr>
                        <td style="text-align:center;padding:5px 0;background:#f5f5f5;font-size:16px">This is an
                            automated email, please do not reply
                        </td>
                    </tr>

                    <tr>
                        <td style="text-align:center">
                            <div style="background:#f5f5f5;width:210px;height:210px;border-radius:50%;margin:15px auto 0">
                                <img style="width:150px;margin-top:20px" src="https://ci4.googleusercontent.com/proxy/bN7WvJtBMRlj-xyTIigllpjYp1O2VsdHGSj2J8l7tksRibBsDFYz_F1Mjr4FY6B1ObrYRv9iXojfzA8Fmxngs9-a4xxYR7E97nxaJR3Xg9tiskrgEdItzDihyMydXRY=s0-d-e1-ft#https://s3.ap-south-1.amazonaws.com/proassetz-static-content/envelope.png" alt="envelop" class="CToWUd a6T" tabindex="0"><div class="a6S" dir="ltr" style="opacity: 0.01; left: 473.5px; top: 320px;"><div id=":ve" class="T-I J-J5-Ji aQv T-I-ax7 L3 a5q" role="button" tabindex="0" aria-label="Download attachment " data-tooltip-class="a1V" data-tooltip="Download"><div class="aSK J-J5-Ji aYr"></div></div></div>
                            </div>
                        </td>
                    </tr>


                    <tr>
                        <td style="padding:10px;font-size:16px;width:100%"><p style="font-weight:bold">
                            
                            <p>Your Fee account balance is running low<p>

                            <p>Account: <b>${address}</b></p>
                            <p>Current Balance: <b>${balance} ETH</b></p>

                            <p style="width:100%;border-top:1px solid #ccc;padding-top:8px;border-top:1px dashed #333">
                                Regards,<br>
                                <strong>Proassetz Team</strong>
                            </p>
                        </td>
                    </tr>


                    


                    <tr>
                        <td>
                            <div align="center" style="font-size:16px;margin-top:5px;padding:5px;width:100%;background:#f5f5f5">
                                2017-2018 © All Rights Reserved.
                                <a href="http://www.proassetz.com" style="color:#f8ac45;text-decoration:none" target="_blank" data-saferedirecturl="https://www.google.com/url?q=http://www.proassetz.com&amp;source=gmail&amp;ust=1537455445631000&amp;usg=AFQjCNHaXsw66tAre9PKpJ4nFaLgiSNh9g">ProAssetz</a>
                            </div>
                        </td>
                    </tr>


                    <tr>
                        <td>


                            <div style="width:auto;float:left;font-size:16px;text-align:left;color:#f8ac45;padding-top:5px;padding-right:10px">

                                <a href="https://medium.com/@proassetz" style="color:#f8ac45;text-decoration:none" target="_blank" data-saferedirecturl="https://www.google.com/url?q=https://medium.com/@proassetz&amp;source=gmail&amp;ust=1537455445631000&amp;usg=AFQjCNGqfDouapJ_skgUMcuXtLf2hfO68Q">Blog</a>

                                | <a href="http://www.proassetz.com" style="color:#f8ac45;text-decoration:none" target="_blank" data-saferedirecturl="https://www.google.com/url?q=http://www.proassetz.com&amp;source=gmail&amp;ust=1537455445631000&amp;usg=AFQjCNHaXsw66tAre9PKpJ4nFaLgiSNh9g"> proassetz.com</a> | <a style="color:#f8ac45;text-decoration:none">Terms
                                of Use </a>
                            </div>


                            <div style="width:auto;float:right">

                                <a href="https://www.facebook.com/proassetz/" style="display:block;width:auto;float:left;margin-left:5px" target="_blank" data-saferedirecturl="https://www.google.com/url?q=https://www.facebook.com/proassetz/&amp;source=gmail&amp;ust=1537455445631000&amp;usg=AFQjCNHKTZEA1WAuZ8-1BujU2Z8FR7ocwA">
                                    <img style="float:left;height:22px" src="https://ci4.googleusercontent.com/proxy/SWUmyg73FTheUOKPwb2lBZrUeUmPQuKTI9FnfD-WIwBZv0j37orRa1BhD5t0gDZsKItHMWR1KZHSF6uhutk5uCKSkOqijWU3R4D0-rvi7giaxLfDsUkI1_KXfqkjJxU=s0-d-e1-ft#https://s3.ap-south-1.amazonaws.com/proassetz-static-content/facebook.png" alt="facebook" class="CToWUd">
                                </a>

                                <a href="https://twitter.com/ProAssetz" style="display:block;width:auto;float:left;margin-left:5px" target="_blank" data-saferedirecturl="https://www.google.com/url?q=https://twitter.com/ProAssetz&amp;source=gmail&amp;ust=1537455445631000&amp;usg=AFQjCNEOc1nHvhrw777G_OkP0cmeoP9SYQ">
                                    <img style="float:left;height:22px" src="https://ci5.googleusercontent.com/proxy/Zad1Mf3E7mQGoNSU5F-Fyi8Lt4O8f-oGqIiVk0eXk_hmGtiPWlRThMlhw6PpCuxrvPjwuJdLPZPM4M9TRGorcc-E2PHEvr8GaOMkMJ_AdUIigZOLtjHQkpyzf3aJ9g=s0-d-e1-ft#https://s3.ap-south-1.amazonaws.com/proassetz-static-content/twitter.png" alt="twitter" class="CToWUd">
                                </a>

                                

                                <a href="https://plus.google.com/u/1/103486663158403606791" style="display:block;width:auto;float:left;margin-left:5px" target="_blank" data-saferedirecturl="https://www.google.com/url?q=https://plus.google.com/u/1/103486663158403606791&amp;source=gmail&amp;ust=1537455445631000&amp;usg=AFQjCNE439IQj9lfyPAscsSysRpmopjNCA">
                                    <img style="float:left;height:22px" src="https://ci6.googleusercontent.com/proxy/DmFmyo0exqBU-_tPbSAo17zq9xPjc2L862f3gWGS94W2bT9gTqVarIOyrzRq1zg51TEX3vtKFQWnkyJTz2uGPmf1AvO-_-8O0rZiL-PDsquvEmUlHYHZmy4pZuifmCPQGN0=s0-d-e1-ft#https://s3.ap-south-1.amazonaws.com/proassetz-static-content/google-plus.png" alt="google plus" class="CToWUd">
                                </a>

                                <a href="https://medium.com/proassetz" style="display:block;width:auto;float:left;margin-left:5px" target="_blank" data-saferedirecturl="https://www.google.com/url?q=https://medium.com/proassetz&amp;source=gmail&amp;ust=1537455445631000&amp;usg=AFQjCNGg1OklW5i412Vj9pIJCxcfwalQmw">
                                    <img style="float:left;height:22px" src="https://ci5.googleusercontent.com/proxy/CV4XFJHGqh9dbi2sHTNRUEB0PWGM39P2x19bTCjj0fjCJqLujzkz2aHoMqg3zoFPffSZgTwi2RXHaWbaNtflvWmzes-3lD9ct4_7CzRgUluXLGIyq44-RP9N5tle=s0-d-e1-ft#https://s3.ap-south-1.amazonaws.com/proassetz-static-content/medium.png" alt="medium" class="CToWUd">
                                </a>

                            </div>


                        </td>
                    </tr>
                    


                </tbody></table>
            </div>
        </td>
    </tr>
</tbody></table>
    `;

}