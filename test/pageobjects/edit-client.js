import Base from './base.js'

/** Edit Client / 3rd Party view. It replaces the table in the same SPA route (the URL does not change). */
class EditClientView extends Base {
    get breadcrumbHome() { return this.byTestId('parties-page-breadcrumb-home-button') }
    get breadcrumbCurrent() { return this.byTestId('parties-page-breadcrumb-current-button') }
    get infoTab() { return this.byTestId('edit-party-tab-info') }
    get creditsTab() { return this.byTestId('edit-party-tab-credits') }
    get partyName() { return this.byTestId('edit-party-name-input') }
    get url() { return this.byTestId('edit-party-url-input') }
    get address() { return this.byTestId('edit-party-address1-input') }
    get address2() { return this.byTestId('edit-party-address2-input') }
    get city() { return this.byTestId('edit-party-city-input') }
    get state() { return this.byTestId('edit-party-state-input') }
    get zip() { return this.byTestId('edit-party-zip-input') }
    get addPhoneButton() { return this.byTestId('phone-panel-add-button') }
    /** Labeled "Update". It only appears once a field has been changed. */
    get updateButton() { return this.byTestId('edit-party-update-button') }
    get addContactButton() { return this.byTestId('edit-party-add-contact-button') }

    /** Text of the "Edit - <client name>" heading (the text is split across nodes, so read it from the DOM). */
    async getHeadingText() {
        return browser.execute(() => {
            const el = [...document.querySelectorAll('body *')]
                .filter((e) => /^Edit - /.test((e.innerText || '').trim()) && e.children.length <= 2)
                .sort((a, b) => a.innerText.length - b.innerText.length)[0]
            return el ? el.innerText.trim() : ''
        })
    }
    phoneType(index = 0) { return this.byTestId(`phone-panel-type-combobox-${index}`) }
    phoneNumber(index = 0) { return this.byTestId(`phone-panel-number-input-${index}`) }

    /** Contact card root: avatar (aria-label = contact name) is four levels below it. */
    contactCard(name) {
        return $(`div:has(> div > div > div > [role="img"][aria-label="${this.cssEscape(name)}"])`)
    }
    get removeButtons() { return $$('[data-testid="person-control-delete-button"]') }
    removeContactButton(name) { return this.contactCard(name).$('[data-testid="person-control-delete-button"]') }

    async waitForOpen(clientName) {
        await this.partyName.waitForDisplayed()
        if (clientName) {
            await browser.waitUntil(async () => (await this.getHeadingText()) === `Edit - ${clientName}`, {
                timeoutMsg: `Edit heading for "${clientName}" did not appear`,
            })
        }
    }

    async fill(data = {}) {
        await this.setValue(this.partyName, data.name)
        await this.setValue(this.url, data.url)
        await this.setValue(this.address, data.address)
        await this.setValue(this.address2, data.address2)
        await this.setValue(this.city, data.city)
        await this.setValue(this.state, data.state)
        await this.setValue(this.zip, data.zip)
    }

    async save() { await this.updateButton.click() }
    async goToTable() { await this.breadcrumbHome.click() }
    async openAddContact() { await this.addContactButton.click() }

    /** Clicks the contact's remove (X) and waits for the "Delete?" prompt. Confirm or cancel separately. */
    async removeContact(name) {
        await this.removeContactButton(name).click()
        await this.confirmDialog.waitForDisplayed()
    }
    async confirmRemove() { await this.confirmYes.click(); await this.confirmDialog.waitForDisplayed({ reverse: true }) }
    async cancelRemove() { await this.confirmNo.click(); await this.confirmDialog.waitForDisplayed({ reverse: true }) }
}

export default new EditClientView()
