import Base from './base.js'

/** Create New Client / 3rd Party modal. The Name field's accessible name is "Client / 3rd Party Name". */
class CreateClientModal extends Base {
    get dialog() { return $('[role="dialog"]') }
    get heading() { return this.dialog.$('h2=Create New Client / 3rd Party') }
    get name() { return this.byTestId('party-dialog-name-input') }
    get address() { return this.byTestId('party-dialog-address1-input') }
    get address2() { return this.byTestId('party-dialog-address2-input') }
    get city() { return this.byTestId('party-dialog-city-input') }
    get state() { return this.byTestId('party-dialog-state-input') }
    get zip() { return this.byTestId('party-dialog-zip-input') }
    get url() { return this.byTestId('party-dialog-url-input') }
    get addPhoneButton() { return this.byTestId('phone-panel-add-button') }
    get createButton() { return this.byTestId('party-dialog-create-button') }
    get cancelButton() { return this.byTestId('party-dialog-cancel-button') }
    /**
     * Warning shown when Name matches an existing client (MTQA-6764 step 9). The app currently shows
     * nothing, so this selector is unconfirmed.
     */
    get duplicateNameWarning() { return this.dialog.$('[role="alert"]') }

    phoneType(index = 0) { return this.byTestId(`phone-panel-type-combobox-${index}`) }
    phoneNumber(index = 0) { return this.byTestId(`phone-panel-number-input-${index}`) }
    removePhoneButton(index) { return this.byTestId(`phone-panel-remove-button-${index}`) }

    async waitForOpen() { await this.name.waitForDisplayed() }
    async waitForClosed() { await this.dialog.waitForDisplayed({ reverse: true }) }

    /** Fill any subset of the text fields: { name, address, address2, city, state, zip, url, phones }. */
    async fill(data = {}) {
        await this.setValue(this.name, data.name)
        await this.setValue(this.address, data.address)
        await this.setValue(this.address2, data.address2)
        await this.setValue(this.city, data.city)
        await this.setValue(this.state, data.state)
        await this.setValue(this.zip, data.zip)
        await this.setValue(this.url, data.url)
        for (const [index, phone] of (data.phones ?? []).entries()) {
            if (index > 0) await this.addPhoneButton.click()
            await this.setPhone(index, phone.number, phone.type)
        }
    }

    /** Opens the phone type drop-down and returns the option labels. Leaves it open. */
    async getPhoneTypeOptions(index = 0) {
        await this.phoneType(index).click()
        return $$('[role="option"]').map((option) => option.getText())
    }

    /** Pick a phone type ("Cell", "Office" or "Other") for the row at `index`. */
    async selectPhoneType(index, type) {
        await this.phoneType(index).click()
        await $(`role/option[name="${type}"]`).click()
    }

    /** Closes the phone type drop-down without choosing a type. */
    async closePhoneTypeOptions() { await browser.keys('Escape') }

    async setPhone(index, number, type) {
        if (type) await this.selectPhoneType(index, type)
        await this.setValue(this.phoneNumber(index), number)
    }

    /** Click Add Phone, then fill the new row. `index` is the position of the new row. */
    async addPhone(index, number, type) {
        await this.addPhoneButton.click()
        await this.phoneNumber(index).waitForDisplayed()
        await this.setPhone(index, number, type)
    }

    async removePhone(index) { await this.removePhoneButton(index).click() }

    async submit() { await this.createButton.click() }
    async cancel() { await this.cancelButton.click() }
    async getValidationMessagesInDialog() { return this.getValidationMessages('[role="dialog"]') }

    /** True when every text field in the dialog is empty (phone type shows "Select Type"). */
    async areAllFieldsEmpty() {
        const values = await browser.execute(() =>
            [...document.querySelectorAll('[role="dialog"] input')].map((input) => input.value))
        return values.every((value) => value === '')
    }

    /** True when the dialog and its buttons are all on screen, so long text did not break the layout. */
    async isLayoutIntact() {
        return (await this.dialog.isDisplayed()) && (await this.createButton.isDisplayed()) && (await this.cancelButton.isDisplayed())
    }
}

export default new CreateClientModal()
