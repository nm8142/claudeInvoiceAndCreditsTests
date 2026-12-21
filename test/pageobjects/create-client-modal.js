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

    phoneType(index = 0) { return this.byTestId(`phone-panel-type-combobox-${index}`) }
    phoneNumber(index = 0) { return this.byTestId(`phone-panel-number-input-${index}`) }

    async waitForOpen() { await this.name.waitForDisplayed() }

    /** Fill any subset of the text fields: { name, address, address2, city, state, zip, url }. */
    async fill(data = {}) {
        await this.setValue(this.name, data.name)
        await this.setValue(this.address, data.address)
        await this.setValue(this.address2, data.address2)
        await this.setValue(this.city, data.city)
        await this.setValue(this.state, data.state)
        await this.setValue(this.zip, data.zip)
        await this.setValue(this.url, data.url)
    }

    /** Pick a phone type ("Cell", "Office" or "Other") for the row at `index`. */
    async selectPhoneType(index, type) {
        await this.phoneType(index).click()
        await $(`role/option[name="${type}"]`).click()
    }

    async setPhone(index, number, type) {
        if (type) await this.selectPhoneType(index, type)
        await this.setValue(this.phoneNumber(index), number)
    }

    /** Click Add Phone, then fill the new (last) row. `index` is the position of the new row. */
    async addPhone(index, number, type) {
        await this.addPhoneButton.click()
        await this.phoneNumber(index).waitForDisplayed()
        await this.setPhone(index, number, type)
    }

    async submit() { await this.createButton.click() }
    async cancel() { await this.cancelButton.click() }
    async isCreateEnabled() { return this.createButton.isEnabled() }
    async waitForClosed() { await this.dialog.waitForDisplayed({ reverse: true }) }
}

export default new CreateClientModal()
