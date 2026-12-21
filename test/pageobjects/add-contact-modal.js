import Base from './base.js'

/**
 * Add Contact modal. The Edit view stays in the DOM behind it, so every lookup is scoped to the dialog
 * (for example the phone controls and `aria/Address` would otherwise match twice).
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

    phoneType(index = 0) { return this.dialog.$(`[data-testid="phone-panel-type-combobox-${index}"]`) }
    phoneNumber(index = 0) { return this.dialog.$(`[data-testid="phone-panel-number-input-${index}"]`) }
    removePhoneButton(index) { return this.dialog.$(`[data-testid="phone-panel-remove-button-${index}"]`) }

    /**
     * After a contact was added, the reopened modal first still holds that contact's name and clears it a few
     * seconds later, wiping anything typed in between and leaving Add New Contact disabled. Wait for that reset.
     */
    async waitForOpen() {
        await this.heading.waitForDisplayed()
        await browser.waitUntil(async () => (await this.name.getValue()) === '', {
            timeoutMsg: 'The Add Contact modal never cleared the previous contact\'s name.',
        })
    }
    async waitForClosed() {
        await browser.waitUntil(async () => !(await this.dialog.isDisplayed()), {
            timeoutMsg: 'The Add Contact modal did not close.',
        })
    }

    /** Fill any subset of the fields: { name, title, email, address, address2, city, state, zip, phones }. */
    async fill(data = {}) {
        await this.setValue(this.name, data.name)
        await this.setValue(this.title, data.title)
        await this.setValue(this.email, data.email)
        await this.setValue(this.address, data.address)
        await this.setValue(this.address2, data.address2)
        await this.setValue(this.city, data.city)
        await this.setValue(this.state, data.state)
        await this.setValue(this.zip, data.zip)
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

    async addPhone(index, number, type) {
        await this.addPhoneButton.click()
        await this.phoneNumber(index).waitForDisplayed()
        await this.setPhone(index, number, type)
    }

    async removePhone(index) { await this.removePhoneButton(index).click() }

    async toggleCreateNew() { await this.createNewSwitch.click() }
    /** Validation runs after typing, so wait for the button to be enabled before clicking it. */
    async submit() {
        await this.submitButton.waitForEnabled()
        await this.submitButton.click()
    }
    async cancel() { await this.cancelButton.click() }
    async getValidationMessagesInDialog() { return this.getValidationMessages('[role="dialog"]') }

    /** True when every text field in the dialog is empty. */
    async areAllFieldsEmpty() {
        const values = await browser.execute(() =>
            [...document.querySelectorAll('[role="dialog"] input[type="text"], [role="dialog"] input:not([type])')]
                .map((input) => input.value))
        return values.every((value) => value === '')
    }

    /** True when the dialog and its buttons are all on screen, so long text did not break the layout. */
    async isLayoutIntact() {
        return (await this.dialog.isDisplayed()) && (await this.submitButton.isDisplayed()) && (await this.cancelButton.isDisplayed())
    }
}

export default new AddContactModal()
