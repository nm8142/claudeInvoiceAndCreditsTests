import Base from './base.js'

class Login extends Base {
    get username() { return $('aria/Username') }
    get password() { return $('aria/Password') }
    get loginButton() { return $('button=Login') }

    /** Credentials come from THECASEWORK_USER / THECASEWORK_PASSWORD only. */
    async login() {
        const user = process.env.THECASEWORK_USER
        const pass = process.env.THECASEWORK_PASSWORD
        if (!user || !pass) {
            throw new Error('Set THECASEWORK_USER and THECASEWORK_PASSWORD in the environment.')
        }
        await this.open('/')
        await this.username.waitForDisplayed()
        await this.username.setValue(user)
        await this.password.setValue(pass)
        await this.loginButton.click()
        // The app redirects through /signin-oidc and then stays on a blank "/" page, so wait for
        // that round trip to finish and open the Clients page directly.
        await browser.waitUntil(async () => (await browser.getUrl()).includes('signin-oidc'), {
            timeout: 15000, timeoutMsg: 'Login did not start the sign-in redirect (check the credentials).',
        })
        await browser.waitUntil(async () => !(await browser.getUrl()).includes('signin-oidc'), { timeout: 30000 })
        await this.open('/account/clientsParties')
        await this.byTestId('vert-nav-clients-parties').waitForExist({ timeout: 30000 })
    }
}

export default new Login()
