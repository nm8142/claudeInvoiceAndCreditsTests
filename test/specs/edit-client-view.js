import login from '../pageobjects/login.js'
import clientsTable from '../pageobjects/clients-table.js'
import editClient from '../pageobjects/edit-client.js'

const QA_CLIENTS = ['QA Edit Open', 'QA Edit Test', 'QA Edit Test Updated', 'QA Validation Test', 'QA Contact Test']

describe('Edit Client / 3rd Party view', () => {
    before(async () => {
        await login.login()
        await clientsTable.deleteClientsNamed(...QA_CLIENTS)
    })

    after(async () => {
        await clientsTable.deleteClientsNamed(...QA_CLIENTS)
    })

    beforeEach(async () => {
        await clientsTable.open()
    })

    it('MTQA-6768: opening and prefilled data', async () => {
        await clientsTable.createClient({
            name: 'QA Edit Open',
            url: 'https://example.com',
            address: '123 Main St',
            address2: 'Suite 100',
            city: 'Springfield',
            state: 'IL',
            zip: '62701',
            phones: [{ type: 'Office', number: '5551234567' }],
        })
        await editClient.openFor('QA Edit Open')
        await editClient.addContact({ name: 'QA Open Contact' })
        await editClient.reloadAndReopen('QA Edit Open')

        // 1. The Edit view opens with the breadcrumb, the heading and the tabs.
        await expect(editClient.breadcrumbHome).toHaveText('Clients/Parties')
        await expect(editClient.breadcrumbCurrent).toHaveText('QA Edit Open')
        expect(await editClient.getHeadingText()).toBe('Edit - QA Edit Open')
        await expect(editClient.infoTab).toBeDisplayed()
        await expect(editClient.creditsTab).toBeDisplayed()
        await expect(editClient.infoTab).toHaveAttribute('aria-selected', 'true')

        // 2. The summary card and every field match the saved record.
        expect(await editClient.getSummaryCardText('QA Edit Open')).toContain('QA Edit Open')
        await expect(editClient.partyName).toHaveValue('QA Edit Open')
        await expect(editClient.url).toHaveValue('https://example.com')
        await expect(editClient.address).toHaveValue('123 Main St')
        await expect(editClient.address2).toHaveValue('Suite 100')
        await expect(editClient.city).toHaveValue('Springfield')
        await expect(editClient.state).toHaveValue('IL')
        await expect(editClient.zip).toHaveValue('62701')
        await expect(editClient.phoneType(0)).toHaveText('Office')
        expect(await editClient.getPhoneDigits(0)).toBe('5551234567')

        // 3. The Contacts panel lists the client's contacts.
        await expect(editClient.contactCard('QA Open Contact')).toBeDisplayed()

        // 4. The Credits tab opens and the Info tab returns.
        await editClient.creditsTab.click()
        await expect(editClient.creditsTab).toHaveAttribute('aria-selected', 'true')
        await editClient.infoTab.click()
        await expect(editClient.infoTab).toHaveAttribute('aria-selected', 'true')
        await expect(editClient.partyName).toHaveValue('QA Edit Open')

        // 5. The Clients/Parties breadcrumb returns to the table.
        await editClient.goToTable()
        await expect(clientsTable.searchBox).toBeDisplayed()
    })

    it('MTQA-6769: update and save client details', async () => {
        await clientsTable.createClient({
            name: 'QA Edit Test',
            url: 'https://example.com',
            address: '1 Old Rd',
            city: 'Oldtown',
            state: 'OH',
            zip: '44444',
            phones: [{ type: 'Cell', number: '5550001111' }],
        })
        await editClient.openFor('QA Edit Test')
        await editClient.addContact({ name: 'QA Edit Contact' })
        await clientsTable.open()
        await clientsTable.rememberRowsOfNonQaClients()
        await editClient.openFor('QA Edit Test')

        // 1. Changing every field and saving updates the summary card.
        await editClient.fill({
            name: 'QA Edit Test Updated',
            url: 'https://example.org',
            address: '99 New Ave',
            address2: 'Floor 2',
            city: 'Newtown',
            state: 'PA',
            zip: '19000',
        })
        await editClient.setPhone(0, '5559998888', 'Office')
        await editClient.save()
        expect(await editClient.getSummaryCardText('QA Edit Test Updated')).toContain('QA Edit Test Updated')

        // 2. The record keeps the new values after a reload, and the table row is updated.
        await editClient.reloadAndReopen('QA Edit Test Updated')
        await expect(editClient.partyName).toHaveValue('QA Edit Test Updated')
        await expect(editClient.url).toHaveValue('https://example.org')
        await expect(editClient.address).toHaveValue('99 New Ave')
        await expect(editClient.address2).toHaveValue('Floor 2')
        await expect(editClient.city).toHaveValue('Newtown')
        await expect(editClient.state).toHaveValue('PA')
        await expect(editClient.zip).toHaveValue('19000')
        await expect(editClient.phoneType(0)).toHaveText('Office')
        expect(await editClient.getPhoneDigits(0)).toBe('5559998888')
        await editClient.goToTable()
        await clientsTable.search('QA Edit Test Updated')
        expect(await clientsTable.getRowAddress('QA Edit Test Updated')).toContain('99 New Ave')
        expect(await clientsTable.countRowsNamed('QA Edit Test')).toBe(0)

        // 3. Adding a phone number saves and removing it saves.
        await editClient.openFor('QA Edit Test Updated')
        await editClient.addPhone(1, '5557776666', 'Cell')
        await editClient.save()
        await editClient.reloadAndReopen('QA Edit Test Updated')
        expect(await editClient.getPhoneDigits(1)).toBe('5557776666')
        await editClient.removePhone(1)
        await editClient.save()
        await editClient.reloadAndReopen('QA Edit Test Updated')
        await expect(editClient.phoneNumber(1)).not.toBeExisting()

        // 4. Leaving with unsaved changes discards them (the app shows no prompt).
        await editClient.fill({ city: 'Unsaved City' })
        await editClient.goToTable()
        await expect(clientsTable.searchBox).toBeDisplayed()
        await editClient.openFor('QA Edit Test Updated')
        await expect(editClient.city).toHaveValue('Newtown')

        // 5. Only the edited client changes: its contact and case count stay, and other clients are untouched.
        await expect(editClient.contactCard('QA Edit Contact')).toBeDisplayed()
        await editClient.goToTable()
        await clientsTable.search('QA Edit Test Updated')
        expect(await clientsTable.getRowCaseCount('QA Edit Test Updated')).toBe('0')
        await clientsTable.clearSearch()
        expect(await clientsTable.areRowsOfNonQaClientsUnchanged()).toBe(true)
    })

    it('MTQA-6770: field validation', async () => {
        await clientsTable.createClient({
            name: 'QA Validation Test',
            url: 'https://example.com',
            address: '5 Valid St',
            city: 'Validtown',
            phones: [{ type: 'Cell', number: '5552223333' }],
        })
        await editClient.openFor('QA Validation Test')

        // 1. Clearing Party Name shows the required message and blocks saving.
        await editClient.fill({ name: '' })
        await editClient.leaveField()
        expect(await editClient.getValidationMessagesOnPage()).toContain('Name is a required field.')
        await expect(editClient.updateButton).not.toBeDisplayed()

        // 2. An invalid URL is flagged and blocks saving. The app shows no message and still offers Update.
        await editClient.fill({ name: 'QA Validation Test', url: 'not a web address' })
        await editClient.leaveField()
        expect.soft(await editClient.getValidationMessagesOnPage()).not.toContain('Name is a required field.')
        await expect.soft(editClient.updateButton).not.toBeDisplayed()
        expect.soft(await editClient.getValidationMessagesOnPage()).not.toHaveLength(0)

        // 3. An invalid phone number blocks saving (the app hides Update and shows no message).
        await editClient.fill({ url: 'https://example.com' })
        await editClient.setPhone(0, 'abcde')
        await expect(editClient.updateButton).not.toBeDisplayed()
        await editClient.setPhone(0, '123')
        await expect(editClient.updateButton).not.toBeDisplayed()
        expect.soft(await editClient.getValidationMessagesOnPage()).not.toHaveLength(0)

        // 4. Over-length text is cut off at the field limit.
        await editClient.setPhone(0, '5552223333')
        await editClient.fill({ address: 'A'.repeat(200), city: 'C'.repeat(100) })
        expect(await editClient.address.getValue()).toHaveLength(150)
        expect(await editClient.city.getValue()).toHaveLength(75)

        // 5. Script-like text is accepted as plain text and never runs.
        await editClient.fill({ address: '<script>alert(1)</script>', city: '<img src=x onerror=alert(1)>' })
        await editClient.leaveField()
        expect(await editClient.isScriptAlertOpen()).toBe(false)
        await expect(editClient.address).toHaveValue('<script>alert(1)</script>')

        // 6. Corrected values clear the messages and the record is unchanged until saved.
        await editClient.fill({ name: '', address: '5 Valid St', city: 'Validtown' })
        await editClient.fill({ name: 'QA Validation Test' })
        expect(await editClient.getValidationMessagesOnPage()).not.toContain('Name is a required field.')
        await editClient.reloadAndReopen('QA Validation Test')
        await expect(editClient.partyName).toHaveValue('QA Validation Test')
        await expect(editClient.address).toHaveValue('5 Valid St')
        await expect(editClient.city).toHaveValue('Validtown')
        await expect(editClient.url).toHaveValue('https://example.com')
        expect(await editClient.getPhoneDigits(0)).toBe('5552223333')
        expect.assertSoftFailures()
    })

    it('MTQA-6771: remove a contact', async () => {
        await clientsTable.createClient({ name: 'QA Contact Test' })
        await editClient.openFor('QA Contact Test')
        await editClient.addContact({
            name: 'QA Contact A',
            title: 'Paralegal',
            email: 'qa.a@example.com',
            phones: [{ type: 'Cell', number: '5551230000' }],
        })
        await editClient.addContactsNamed('QA Contact B', 'QA Contact C')

        // 1. Each contact card shows the name, title, email and phone with a remove control.
        await expect(editClient.contactCard('QA Contact A')).toHaveText(expect.stringContaining('QA Contact A'))
        await expect(editClient.contactCard('QA Contact A')).toHaveText(expect.stringContaining('Paralegal'))
        await expect(editClient.contactCard('QA Contact A')).toHaveText(expect.stringContaining('qa.a@example.com'))
        expect(await editClient.getContactCardDigits('QA Contact A')).toContain('5551230000')
        await expect(editClient.removeContactButton('QA Contact A')).toBeDisplayed()

        // 2. The remove prompt appears, and canceling keeps the contact.
        await editClient.removeContact('QA Contact B')
        await expect(editClient.confirmDialog).toHaveText(expect.stringContaining('remove this person'))
        await editClient.cancelRemove()
        await expect(editClient.contactCard('QA Contact B')).toBeDisplayed()

        // 3. Confirming removes the contact and leaves the others unchanged.
        await editClient.removeContact('QA Contact B')
        await editClient.confirmRemove()
        await expect(editClient.contactCard('QA Contact B')).not.toBeExisting()
        await expect(editClient.contactCard('QA Contact A')).toBeDisplayed()
        await expect(editClient.contactCard('QA Contact C')).toBeDisplayed()
        await expect(editClient.contactCard('QA Contact A')).toHaveText(expect.stringContaining('Paralegal'))

        // 4. The contact stays removed after a reload and the client is not deleted.
        await editClient.reloadAndReopen('QA Contact Test')
        await expect(editClient.contactCard('QA Contact B')).not.toBeExisting()
        await expect(editClient.contactCard('QA Contact A')).toBeDisplayed()
        await expect(editClient.contactCard('QA Contact C')).toBeDisplayed()
        await editClient.goToTable()
        await clientsTable.search('QA Contact Test')
        expect(await clientsTable.countRowsNamed('QA Contact Test')).toBe(1)
    })
})
