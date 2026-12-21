import Base from './base.js'

/**
 * Add Contact modal. The Edit view stays in the DOM behind it, so every lookup is scoped to the dialog
 * (for example `aria/Address` would match twice otherwise).
 */
class AddContactModal extends Base {
    get dialog() { return $('[role="dialog"]') }
    get heading() { return this.dialog.$('h2=Add Contact') }
    get createNewSwitch() { return this.byTestId('select-contacts-create-new-contact-link') }
    get name() { return this.byTestId('select-contacts-name-input') }
    get title() { return this.byTestId('select-contacts-title-input') }
    get email() { return this.byTestId('select-contacts-email-input') }
    get address() { return this.byTestId('select-contacts-address1-input') }
    get address2() { return this.byTestId('select-contacts-address2-input') }
    get city() { return this.byTestId('select-contacts-city-input') }
    get state() { return this.byTestId('select-contacts-state-input') }
    get zip() { return this.byTestId('select-contacts-zip-input') }
    get addPhoneButton() { return this.dialog.$('[data-testid="phone-panel-add-button"]') }
    /** "Add New Contact" while the toggle is on, "Select Contacts" while it is off. */
    get submitButton() { return this.byTestId('select-contacts-submit-button') }
    get cancelButton() { return this.byTestId('select-contacts-cancel-button') }
    /** Validation message under Name ("Name is a required field."), role=alert. */
    get nameRequiredMessage() { return this.dialog.$('[role="alert"]') }

    phoneType(index = 0) { return this.dialog.$(`[data-testid="phone-panel-type-combobox-${index}"]`) }
    phoneNumber(index = 0) { return this.dialog.$(`[data-testid="phone-panel-number-input-${index}"]`) }

    async waitForOpen() { await this.heading.waitForDisplayed() }

    async fill(data = {}) {
        await this.setValue(this.name, data.name)
        await this.setValue(this.title, data.title)
        await this.setValue(this.email, data.email)
        await this.setValue(this.address, data.address)
        await this.setValue(this.address2, data.address2)
        await this.setValue(this.city, data.city)
        await this.setValue(this.state, data.state)
        await this.setValue(this.zip, data.zip)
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

    async addPhone(index, number, type) {
        await this.addPhoneButton.click()
        await this.phoneNumber(index).waitForDisplayed()
        await this.setPhone(index, number, type)
    }

    async isCreateNewOn() { return this.createNewSwitch.isSelected() }
    async toggleCreateNew() { await this.createNewSwitch.click() }
    async submit() { await this.submitButton.click() }
    async cancel() { await this.cancelButton.click() }
    async isSubmitEnabled() { return this.submitButton.isEnabled() }
    async waitForClosed() { await this.dialog.waitForDisplayed({ reverse: true }) }
}

export default new AddContactModal()
