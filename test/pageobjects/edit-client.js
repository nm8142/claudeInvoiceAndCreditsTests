import Base from './base.js'
import clientsTable from './clients-table.js'
import addContactModal from './add-contact-modal.js'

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
    /** Labeled "Update". It only appears while a field has been changed and every field is valid. */
    get updateButton() { return this.byTestId('edit-party-update-button') }
    get addContactButton() { return this.byTestId('edit-party-add-contact-button') }

    phoneType(index = 0) { return this.byTestId(`phone-panel-type-combobox-${index}`) }
    phoneNumber(index = 0) { return this.byTestId(`phone-panel-number-input-${index}`) }
    removePhoneButton(index) { return this.byTestId(`phone-panel-remove-button-${index}`) }

    /** Contact card root: the avatar (aria-label = contact name) is four levels below it. */
    contactCard(name) {
        return $(`div:has(> div > div > div > [role="img"][aria-label="${this.cssEscape(name)}"])`)
    }
    contactAvatar(name) { return this.contactCard(name).$('[role="img"]') }
    removeContactButton(name) { return this.contactCard(name).$('[data-testid="person-control-delete-button"]') }

    // --- Opening ------------------------------------------------------------------------------------------

    /** Text of the "Edit - <client name>" heading (the text is split across nodes, so read it from the DOM). */
    async getHeadingText() {
        return browser.execute(() => {
            const heading = [...document.querySelectorAll('body *')]
                .filter((e) => /^Edit - /.test((e.innerText || '').trim()) && e.children.length <= 2)
                .sort((a, b) => a.innerText.length - b.innerText.length)[0]
            return heading ? heading.innerText.trim() : ''
        })
    }

    async waitForOpen(clientName) {
        await this.partyName.waitForDisplayed()
        await browser.waitUntil(async () => (await this.getHeadingText()) === `Edit - ${clientName}`, {
            timeoutMsg: `Edit heading for "${clientName}" did not appear`,
        })
    }

    /** From anywhere: opens the table, finds the client and chooses Edit in its row menu. */
    async openFor(clientName) {
        await clientsTable.open()
        await clientsTable.search(clientName)
        await clientsTable.editRow(clientName)
        await this.waitForOpen(clientName)
    }

    /** Reloads the page (which returns to the table) and opens the same client's Edit view again. */
    async reloadAndReopen(clientName) {
        await clientsTable.reload()
        await clientsTable.search(clientName)
        await clientsTable.editRow(clientName)
        await this.waitForOpen(clientName)
    }

    async goToTable() { await this.breadcrumbHome.click() }

    // --- Fields -------------------------------------------------------------------------------------------

    /** Fill any subset of the text fields: { name, url, address, address2, city, state, zip }. */
    async fill(data = {}) {
        await this.setValue(this.partyName, data.name)
        await this.setValue(this.url, data.url)
        await this.setValue(this.address, data.address)
        await this.setValue(this.address2, data.address2)
        await this.setValue(this.city, data.city)
        await this.setValue(this.state, data.state)
        await this.setValue(this.zip, data.zip)
    }

    async save() {
        await this.updateButton.click()
        await this.updateButton.waitForDisplayed({ reverse: true })
    }

    async getValidationMessagesOnPage() { return this.getValidationMessages('body') }

    // --- Phones -------------------------------------------------------------------------------------------

    async selectPhoneType(index, type) {
        await this.phoneType(index).click()
        await $(`role/option[name="${type}"]`).click()
    }

    async setPhone(index, number, type) {
        if (type) await this.selectPhoneType(index, type)
        await this.setValue(this.phoneNumber(index), number)
    }

    async addPhone(index, number, type) {
        await this.addPhoneButton.click()
        await this.phoneNumber(index).waitForDisplayed()
        await this.setPhone(index, number, type)
    }

    async removePhone(index) { await this.removePhoneButton(index).click() }

    async getPhoneDigits(index) { return this.digitsOf(await this.phoneNumber(index).getValue()) }
    async getPhoneTypeText(index) { return this.phoneType(index).getText() }

    // --- Summary card -------------------------------------------------------------------------------------

    /** Text of the summary card (initials avatar, name and the details under it) for the named client. */
    async getSummaryCardText(clientName) {
        return browser.execute((name) => {
            let node = [...document.querySelectorAll('[role="img"]')].find((e) => e.getAttribute('aria-label') === name)
            while (node.parentElement && !node.parentElement.querySelector('input')) node = node.parentElement
            return node.innerText.replace(/\s+/g, ' ').trim()
        }, clientName)
    }

    // --- Contacts -----------------------------------------------------------------------------------------

    async openAddContact() {
        await this.addContactButton.click()
        await addContactModal.waitForOpen()
    }

    /** Adds a new contact through the Add Contact modal: { name, title, email, address..., phones }. */
    async addContact(data) {
        await this.openAddContact()
        await addContactModal.fill(data)
        await addContactModal.submit()
        await addContactModal.waitForClosed()
        await this.contactCard(data.name).waitForDisplayed()
    }

    async addContactsNamed(...names) {
        for (const name of names) await this.addContact({ name })
    }

    async getContactCardText(name) { return this.contactCard(name).getText() }
    async getContactCardDigits(name) { return this.digitsOf(await this.getContactCardText(name)) }

    /** Clicks the contact's remove (X) and waits for the "Delete?" prompt. Confirm or cancel separately. */
    async removeContact(name) {
        await this.removeContactButton(name).click()
        await this.confirmDialog.waitForDisplayed()
    }

    async confirmRemove() {
        await this.confirmYes.click()
        await this.confirmDialog.waitForDisplayed({ reverse: true })
    }

    async cancelRemove() {
        await this.confirmNo.click()
        await this.confirmDialog.waitForDisplayed({ reverse: true })
    }
}

export default new EditClientView()
