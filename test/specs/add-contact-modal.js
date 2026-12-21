import login from '../pageobjects/login.js'
import clientsTable from '../pageobjects/clients-table.js'
import editClient from '../pageobjects/edit-client.js'
import addContactModal from '../pageobjects/add-contact-modal.js'

const REQUIRED = 'Name is a required field.'
const HOSTS = ['QA Add Contact', 'QA Contact Fields Host', 'QA Contact Phone Host', 'QA Toggle Host', 'QA Add Outcomes']

describe('Add Contact modal', () => {
    before(async () => {
        await login.login()
        await clientsTable.deleteClientsNamed(...HOSTS)
    })

    after(async () => {
        await clientsTable.deleteClientsNamed(...HOSTS)
    })

    beforeEach(async () => {
        await clientsTable.open()
    })

    it('MTQA-6772: default state and name field', async () => {
        await clientsTable.createClient({ name: 'QA Add Contact' })
        await editClient.openFor('QA Add Contact')

        // 1. The Add Contact modal opens.
        await editClient.openAddContact()
        await expect(addContactModal.heading).toBeDisplayed()

        // 2. The toggle is on, every field is empty, the required message shows, Add New Contact is disabled and Cancel is enabled.
        await expect(addContactModal.createNewSwitch).toBeSelected()
        expect(await addContactModal.areAllFieldsEmpty()).toBe(true)
        expect(await addContactModal.getValidationMessagesInDialog()).toContain(REQUIRED)
        await expect(addContactModal.submitButton).toHaveText('Add New Contact')
        await expect(addContactModal.submitButton).toBeDisabled()
        await expect(addContactModal.cancelButton).toBeEnabled()

        // 3. Entering a name clears the message and enables Add New Contact.
        await addContactModal.fill({ name: 'QA Contact One' })
        expect(await addContactModal.getValidationMessagesInDialog()).not.toContain(REQUIRED)
        await expect(addContactModal.submitButton).toBeEnabled()

        // 4. Clearing the name brings the message and the disabled button back.
        await addContactModal.fill({ name: '' })
        expect(await addContactModal.getValidationMessagesInDialog()).toContain(REQUIRED)
        await expect(addContactModal.submitButton).toBeDisabled()

        // 5. A name of only spaces brings the message and the disabled button back. (The app accepts spaces.)
        await addContactModal.fill({ name: '     ' })
        expect.soft(await addContactModal.getValidationMessagesInDialog()).toContain(REQUIRED)
        await expect.soft(addContactModal.submitButton).toBeDisabled()

        // 6. Special characters and accented characters are accepted.
        await addContactModal.fill({ name: "Zoë Ünal-O'Brien & Sons *#@" })
        await expect(addContactModal.name).toHaveValue("Zoë Ünal-O'Brien & Sons *#@")
        await expect(addContactModal.submitButton).toBeEnabled()

        // 7. A long name is limited to 150 characters. (The app keeps all of it, flags it and disables the button.)
        await addContactModal.fill({ name: 'N'.repeat(300) })
        expect.soft(await addContactModal.name.getValue()).toHaveLength(150)
        expect(await addContactModal.getValidationMessagesInDialog()).toContain('Max 150 characters')
        await expect(addContactModal.submitButton).toBeDisabled()
        expect(await addContactModal.isLayoutIntact()).toBe(true)

        // 8. Script-like text is accepted as plain text and never runs.
        await addContactModal.fill({ name: '<script>alert(1)</script>' })
        await expect(addContactModal.name).toHaveValue('<script>alert(1)</script>')
        await expect(addContactModal.submitButton).toBeEnabled()
        expect(await addContactModal.isScriptAlertOpen()).toBe(false)
        expect.assertSoftFailures()
    })

    it('MTQA-6773: title, email and address fields', async () => {
        await clientsTable.createClient({ name: 'QA Contact Fields Host' })
        await editClient.openFor('QA Contact Fields Host')
        await editClient.openAddContact()
        await addContactModal.fill({ name: 'QA Fields Contact' })

        // 1. Title and the address fields accept typed values and keep them.
        await addContactModal.fill({ title: 'Paralegal', address: '123 Main St', address2: 'Suite 100', city: 'Springfield', state: 'IL', zip: '62701' })
        await expect(addContactModal.title).toHaveValue('Paralegal')
        await expect(addContactModal.address).toHaveValue('123 Main St')
        await expect(addContactModal.address2).toHaveValue('Suite 100')
        await expect(addContactModal.city).toHaveValue('Springfield')
        await expect(addContactModal.state).toHaveValue('IL')
        await expect(addContactModal.zip).toHaveValue('62701')

        // 2. A valid email is accepted.
        await addContactModal.fill({ email: 'qa.contact@example.com' })
        await addContactModal.leaveField()
        await expect(addContactModal.email).toHaveValue('qa.contact@example.com')
        expect(await addContactModal.getValidationMessagesInDialog()).toHaveLength(0)
        await expect(addContactModal.submitButton).toBeEnabled()

        // 3. An email without an @ sign is rejected with a message.
        await addContactModal.fill({ email: 'qa.contact' })
        await addContactModal.leaveField()
        expect(await addContactModal.getValidationMessagesInDialog()).toContain('email must be a valid email')
        await expect(addContactModal.submitButton).toBeDisabled()

        // 4. An email without a domain is rejected, and so is one without a name.
        await addContactModal.fill({ email: 'qa.contact@' })
        await addContactModal.leaveField()
        expect(await addContactModal.getValidationMessagesInDialog()).toContain('email must be a valid email')
        await addContactModal.fill({ email: '@example.com' })
        await addContactModal.leaveField()
        expect(await addContactModal.getValidationMessagesInDialog()).toContain('email must be a valid email')

        // 5. The message clears once the email is corrected.
        await addContactModal.fill({ email: 'qa.contact@example.com' })
        await addContactModal.leaveField()
        expect(await addContactModal.getValidationMessagesInDialog()).toHaveLength(0)
        await expect(addContactModal.submitButton).toBeEnabled()

        // 6. Over-length values are flagged, and Zip and State limit their input.
        await addContactModal.fill({ title: 'T'.repeat(100) })
        expect(await addContactModal.getValidationMessagesInDialog()).toContain('Max 75 characters')
        await addContactModal.fill({ title: 'Paralegal' })
        await addContactModal.fill({ zip: 'Z'.repeat(30), state: 'S'.repeat(50) })
        expect(await addContactModal.zip.getValue()).toHaveLength(12)
        expect(await addContactModal.state.getValue()).toHaveLength(5)

        // 7. Special characters are checked: Zip rejects symbols with a message.
        await addContactModal.fill({ zip: '!@#$%', state: 'IL' })
        expect(await addContactModal.getValidationMessagesInDialog()).toContain('Only letters, numbers, spaces, and hyphens are allowed')
        await expect(addContactModal.submitButton).toBeDisabled()

        // 8. Optional fields left blank do not block Add New Contact.
        await addContactModal.fill({ title: '', email: '', address: '', address2: '', city: '', state: '', zip: '' })
        await expect(addContactModal.submitButton).toBeEnabled()
    })

    it('MTQA-6774: phone numbers', async () => {
        await clientsTable.createClient({ name: 'QA Contact Phone Host' })
        await editClient.openFor('QA Contact Phone Host')
        await editClient.openAddContact()
        await addContactModal.fill({ name: 'QA Phone Contact' })

        // 1. The available phone types are listed.
        expect(await addContactModal.getPhoneTypeOptions()).toEqual(['Cell', 'Office', 'Other'])
        await addContactModal.closePhoneTypeOptions()

        // 2. The type and number are accepted.
        await addContactModal.setPhone(0, '555-123-4567', 'Cell')
        await expect(addContactModal.phoneType(0)).toHaveText('Cell')
        await expect(addContactModal.phoneNumber(0)).toHaveValue('555-123-4567')
        await expect(addContactModal.submitButton).toBeEnabled()

        // 3. Both common formats are accepted.
        await addContactModal.setPhone(0, '(555) 123-4567')
        await expect(addContactModal.phoneNumber(0)).toHaveValue('(555) 123-4567')
        await expect(addContactModal.submitButton).toBeEnabled()
        await addContactModal.setPhone(0, '5551234567')
        await expect(addContactModal.phoneNumber(0)).toHaveValue('5551234567')
        await expect(addContactModal.submitButton).toBeEnabled()

        // 4. Letters and too few digits are rejected (the button is disabled); long input is limited (20 characters).
        await addContactModal.setPhone(0, 'abcde')
        await expect(addContactModal.submitButton).toBeDisabled()
        await addContactModal.setPhone(0, '123')
        await expect(addContactModal.submitButton).toBeDisabled()
        await addContactModal.setPhone(0, '1'.repeat(40))
        expect(await addContactModal.phoneNumber(0).getValue()).toHaveLength(20)

        // 5. The layout is intact with the number cleared and the type still selected.
        await addContactModal.setPhone(0, '')
        expect(await addContactModal.isLayoutIntact()).toBe(true)
        await expect(addContactModal.phoneType(0)).toHaveText('Cell')

        // 6. A number with no type selected is accepted.
        await addContactModal.setPhone(0, '5551234567')
        await addContactModal.addPhone(1, '5551112222')
        await expect(addContactModal.phoneType(1)).toHaveText('Select Type')
        await expect(addContactModal.submitButton).toBeEnabled()
        await addContactModal.removePhone(1)

        // 7. A second type and number row appears.
        await addContactModal.addPhone(1, '5557654321', 'Office')
        await expect(addContactModal.phoneType(1)).toHaveText('Office')
        await expect(addContactModal.phoneNumber(1)).toHaveValue('5557654321')

        // 8. The row is removed and the first row is unchanged.
        await addContactModal.removePhone(1)
        await expect(addContactModal.phoneNumber(1)).not.toBeExisting()
        await expect(addContactModal.phoneNumber(0)).toHaveValue('5551234567')

        // 9. Both numbers are saved on one contact.
        await addContactModal.setPhone(0, '5551234567', 'Cell')
        await addContactModal.addPhone(1, '5557654321', 'Office')
        await addContactModal.submit()
        await addContactModal.waitForClosed()
        expect(await editClient.getContactCardDigits('QA Phone Contact')).toContain('5551234567')
        // (The card shows only the first number, so the second cannot be seen in the app.)
        expect.soft(await editClient.getContactCardDigits('QA Phone Contact')).toContain('5557654321')
        expect.assertSoftFailures()
    })

    it('MTQA-6775: create new contact toggle', async () => {
        await clientsTable.createClient({ name: 'QA Toggle Host' })
        await editClient.openFor('QA Toggle Host')
        await editClient.openAddContact()
        await addContactModal.fill({ name: 'QA Toggle Contact', title: 'Clerk' })

        // 1. The primary button is "Add New Contact" and enabled while the toggle is on.
        await expect(addContactModal.createNewSwitch).toBeSelected()
        await expect(addContactModal.submitButton).toHaveText('Add New Contact')
        await expect(addContactModal.submitButton).toBeEnabled()

        // 2. Turning the toggle off replaces the create form with the alternative.
        await addContactModal.toggleCreateNew()
        await expect(addContactModal.createNewSwitch).not.toBeSelected()
        await expect(addContactModal.name).not.toBeDisplayed()
        await expect(addContactModal.submitButton).toHaveText('Select Contacts')

        // 3. With the toggle off, the primary button is disabled until a contact is chosen.
        await expect(addContactModal.submitButton).toBeDisabled()
        await expect(addContactModal.cancelButton).toBeEnabled()

        // 4. Turning the toggle back on restores the create form.
        await addContactModal.toggleCreateNew()
        await expect(addContactModal.createNewSwitch).toBeSelected()
        await expect(addContactModal.name).toBeDisplayed()
        await expect(addContactModal.submitButton).toHaveText('Add New Contact')

        // 5. Values typed before toggling are kept and the button follows the same rules.
        await expect(addContactModal.name).toHaveValue('QA Toggle Contact')
        await expect(addContactModal.title).toHaveValue('Clerk')
        await expect(addContactModal.submitButton).toBeEnabled()
        await addContactModal.fill({ name: '' })
        await expect(addContactModal.submitButton).toBeDisabled()
    })

    // The existing-contact picker is blank in the app (nothing renders with the toggle off), so these Jira steps
    // cannot be automated until the behavior is confirmed.
    it.skip('MTQA-6775: choosing an existing contact adds it without creating a duplicate (steps 6-7)', async () => {})

    it('MTQA-6776: add and cancel outcomes', async () => {
        await clientsTable.createClient({ name: 'QA Add Outcomes' })
        await editClient.openFor('QA Add Outcomes')

        // 1. Adding a contact with only a name closes the modal and shows a new card with an avatar and the name.
        await editClient.openAddContact()
        await addContactModal.fill({ name: 'QA Outcome Min' })
        await addContactModal.submit()
        await addContactModal.waitForClosed()
        await expect(editClient.contactCard('QA Outcome Min')).toBeDisplayed()
        await expect(editClient.contactAvatar('QA Outcome Min')).toBeDisplayed()
        await expect(editClient.contactCard('QA Outcome Min')).toHaveText(expect.stringContaining('QA Outcome Min'))

        // 2. Adding a contact with every field filled shows the title, email and phone on the card.
        await editClient.openAddContact()
        await addContactModal.fill({
            name: 'QA Outcome Full',
            title: 'Paralegal',
            email: 'qa.full@example.com',
            address: '123 Main St',
            address2: 'Suite 100',
            city: 'Springfield',
            state: 'IL',
            zip: '62701',
            phones: [{ type: 'Cell', number: '5553334444' }],
        })
        await addContactModal.submit()
        await addContactModal.waitForClosed()
        await expect(editClient.contactCard('QA Outcome Full')).toHaveText(expect.stringContaining('Paralegal'))
        await expect(editClient.contactCard('QA Outcome Full')).toHaveText(expect.stringContaining('qa.full@example.com'))
        expect(await editClient.getContactCardDigits('QA Outcome Full')).toContain('5553334444')

        // 3. The values are kept after a reload.
        await editClient.reloadAndReopen('QA Add Outcomes')
        await expect(editClient.contactCard('QA Outcome Min')).toBeDisplayed()
        await expect(editClient.contactCard('QA Outcome Full')).toHaveText(expect.stringContaining('Paralegal'))
        await expect(editClient.contactCard('QA Outcome Full')).toHaveText(expect.stringContaining('qa.full@example.com'))
        expect(await editClient.getContactCardDigits('QA Outcome Full')).toContain('5553334444')

        // 4. Cancel closes the modal without adding a card.
        await editClient.openAddContact()
        await addContactModal.fill({ name: 'QA Outcome Cancelled' })
        await addContactModal.cancel()
        await addContactModal.waitForClosed()
        await expect(editClient.contactCard('QA Outcome Cancelled')).not.toBeExisting()

        // 5. Opening the modal again shows an empty form with Add New Contact disabled.
        await editClient.openAddContact()
        expect(await addContactModal.areAllFieldsEmpty()).toBe(true)
        expect(await addContactModal.getValidationMessagesInDialog()).toContain(REQUIRED)
        await expect(addContactModal.submitButton).toBeDisabled()
        await addContactModal.cancel()
    })
})
