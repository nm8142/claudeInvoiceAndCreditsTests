import login from '../pageobjects/login.js'
import clientsTable from '../pageobjects/clients-table.js'
import createClientModal from '../pageobjects/create-client-modal.js'
import editClient from '../pageobjects/edit-client.js'

describe('Create New Client / 3rd Party modal', () => {
    before(async () => {
        await login.login()
        await clientsTable.deleteClientsNamed('QA Duplicate Name', 'QA Phone Test', 'QA Create Min', 'QA Create Full', 'QA Create Cancel')
    })

    after(async () => {
        await clientsTable.deleteClientsNamed('QA Duplicate Name', 'QA Phone Test', 'QA Create Min', 'QA Create Full', 'QA Create Cancel')
    })

    beforeEach(async () => {
        await clientsTable.open()
    })

    it('MTQA-6764: default state and name field', async () => {
        await clientsTable.createClient({ name: 'QA Duplicate Name' })

        // 1. The Create New Client / 3rd Party modal opens.
        await clientsTable.openCreateModal()
        await expect(createClientModal.heading).toBeDisplayed()

        // 2. Every field is empty, Name is required, Create is disabled and Cancel is enabled.
        await expect(createClientModal.name).toHaveValue('')
        await expect(createClientModal.name).toHaveAttribute('required')
        await expect(createClientModal.address).toHaveValue('')
        await expect(createClientModal.address2).toHaveValue('')
        await expect(createClientModal.city).toHaveValue('')
        await expect(createClientModal.state).toHaveValue('')
        await expect(createClientModal.zip).toHaveValue('')
        await expect(createClientModal.phoneType(0)).toHaveText('Select Type')
        await expect(createClientModal.phoneNumber(0)).toHaveValue('')
        await expect(createClientModal.addPhoneButton).toBeDisplayed()
        await expect(createClientModal.url).toHaveValue('')
        await expect(createClientModal.createButton).toBeDisabled()
        await expect(createClientModal.cancelButton).toBeEnabled()

        // 3. The Create button becomes enabled.
        await createClientModal.fill({ name: 'QA Client One' })
        await expect(createClientModal.createButton).toBeEnabled()

        // 4. The Create button is disabled again.
        await createClientModal.fill({ name: '' })
        await expect(createClientModal.createButton).toBeDisabled()

        // 5. The Create button stays disabled. (The app enables it for spaces only.)
        await createClientModal.fill({ name: '     ' })
        await expect.soft(createClientModal.createButton).toBeDisabled()

        // 6. The text is accepted as typed and Create is enabled.
        await createClientModal.fill({ name: "Zoë Ünal-O'Brien & Sons *#@" })
        await expect(createClientModal.name).toHaveValue("Zoë Ünal-O'Brien & Sons *#@")
        await expect(createClientModal.createButton).toBeEnabled()

        // 7. The text is limited consistently (150 characters) without breaking the modal layout.
        await createClientModal.fill({ name: 'N'.repeat(300) })
        expect(await createClientModal.name.getValue()).toHaveLength(150)
        expect(await createClientModal.isLayoutIntact()).toBe(true)

        // 8. The text is accepted as plain text and no script runs.
        await createClientModal.fill({ name: '<script>alert(1)</script>' })
        await expect(createClientModal.name).toHaveValue('<script>alert(1)</script>')
        await expect(createClientModal.createButton).toBeEnabled()
        expect(await createClientModal.isScriptAlertOpen()).toBe(false)

        // 9. A warning appears that the name matches an existing client/3rd party. (The app shows none.)
        await createClientModal.fill({ name: 'QA Duplicate Name' })
        await expect.soft(createClientModal.duplicateNameWarning).toBeDisplayed()
        expect.assertSoftFailures()
    })

    it('MTQA-6765: address and url fields', async () => {
        await clientsTable.openCreateModal()
        await createClientModal.fill({ name: 'QA Address Test' })

        // 1. All values are accepted as typed.
        await createClientModal.fill({ address: '123 Main St', address2: 'Suite 100', city: 'Springfield', state: 'IL', zip: '62701' })
        await expect(createClientModal.address).toHaveValue('123 Main St')
        await expect(createClientModal.address2).toHaveValue('Suite 100')
        await expect(createClientModal.city).toHaveValue('Springfield')
        await expect(createClientModal.state).toHaveValue('IL')
        await expect(createClientModal.zip).toHaveValue('62701')

        // 2. Every entered value is kept while another field changes.
        await createClientModal.fill({ url: 'example.com' })
        await createClientModal.fill({ city: 'Chicago' })
        await expect(createClientModal.name).toHaveValue('QA Address Test')
        await expect(createClientModal.address).toHaveValue('123 Main St')
        await expect(createClientModal.address2).toHaveValue('Suite 100')
        await expect(createClientModal.city).toHaveValue('Chicago')
        await expect(createClientModal.state).toHaveValue('IL')
        await expect(createClientModal.zip).toHaveValue('62701')
        await expect(createClientModal.url).toHaveValue('example.com')

        // 3. Zip accepts letters, rejects symbols with a message, and limits long input (12 characters).
        await createClientModal.fill({ zip: 'ABCDE' })
        await expect(createClientModal.zip).toHaveValue('ABCDE')
        await expect(createClientModal.createButton).toBeEnabled()
        await createClientModal.fill({ zip: '!@#$%' })
        expect(await createClientModal.getValidationMessagesInDialog()).toContain('Only letters, numbers, spaces, and hyphens are allowed')
        await expect(createClientModal.createButton).toBeDisabled()
        await createClientModal.fill({ zip: 'Z'.repeat(30) })
        expect(await createClientModal.zip.getValue()).toHaveLength(12)
        expect(await createClientModal.isLayoutIntact()).toBe(true)

        // 4. State rejects digits with a message and limits long input (5 characters).
        await createClientModal.fill({ state: '12' })
        expect(await createClientModal.getValidationMessagesInDialog()).toContain('Only letters, spaces, hyphens, apostrophes, and periods are allowed')
        await expect(createClientModal.createButton).toBeDisabled()
        await createClientModal.fill({ state: 'S'.repeat(50) })
        expect(await createClientModal.state.getValue()).toHaveLength(5)

        // 5. A message states that the Url is not a valid web address. (The app shows none.)
        await createClientModal.fill({ url: 'not a web address' })
        await createClientModal.leaveField()
        expect.soft(await createClientModal.getValidationMessagesInDialog()).not.toHaveLength(0)

        // 6. The message clears and the value is accepted.
        await createClientModal.fill({ url: 'https://example.com' })
        await createClientModal.leaveField()
        expect(await createClientModal.getValidationMessagesInDialog()).toHaveLength(0)
        await expect(createClientModal.url).toHaveValue('https://example.com')

        // 7. Create stays enabled with only Name filled.
        await createClientModal.fill({ address: '', address2: '', city: '', state: '', zip: '', url: '' })
        await expect(createClientModal.createButton).toBeEnabled()
        expect.assertSoftFailures()
    })

    it('MTQA-6766: phone numbers', async () => {
        await clientsTable.openCreateModal()
        await createClientModal.fill({ name: 'QA Phone Test' })

        // 1. The available phone types are listed.
        expect(await createClientModal.getPhoneTypeOptions()).toEqual(['Cell', 'Office', 'Other'])
        await createClientModal.closePhoneTypeOptions()

        // 2. The type and number are accepted.
        await createClientModal.setPhone(0, '555-123-4567', 'Cell')
        await expect(createClientModal.phoneType(0)).toHaveText('Cell')
        await expect(createClientModal.phoneNumber(0)).toHaveValue('555-123-4567')
        await expect(createClientModal.createButton).toBeEnabled()

        // 3. Both common formats are accepted.
        await createClientModal.setPhone(0, '(555) 123-4567')
        await expect(createClientModal.phoneNumber(0)).toHaveValue('(555) 123-4567')
        await expect(createClientModal.createButton).toBeEnabled()
        await createClientModal.setPhone(0, '5551234567')
        await expect(createClientModal.phoneNumber(0)).toHaveValue('5551234567')
        await expect(createClientModal.createButton).toBeEnabled()

        // 4. Letters and too few digits are rejected (Create is disabled); long input is limited (20 characters).
        await createClientModal.setPhone(0, 'abcde')
        await expect(createClientModal.createButton).toBeDisabled()
        await createClientModal.setPhone(0, '123')
        await expect(createClientModal.createButton).toBeDisabled()
        await createClientModal.setPhone(0, '1'.repeat(40))
        expect(await createClientModal.phoneNumber(0).getValue()).toHaveLength(20)

        // 5. The layout is intact with the number cleared and the type still selected.
        await createClientModal.setPhone(0, '')
        expect(await createClientModal.isLayoutIntact()).toBe(true)
        await expect(createClientModal.phoneType(0)).toHaveText('Cell')

        // 6. A number with no type selected is accepted. (A chosen type cannot be cleared, so a new row is used.)
        await createClientModal.setPhone(0, '5551234567')
        await createClientModal.addPhone(1, '5551112222')
        await expect(createClientModal.phoneType(1)).toHaveText('Select Type')
        await expect(createClientModal.phoneNumber(1)).toHaveValue('5551112222')
        await expect(createClientModal.createButton).toBeEnabled()
        await createClientModal.removePhone(1)

        // 7. A second type and number row appears.
        await createClientModal.addPhone(1, '5557654321', 'Office')
        await expect(createClientModal.phoneNumber(1)).toBeDisplayed()
        await expect(createClientModal.phoneType(1)).toHaveText('Office')
        await expect(createClientModal.phoneNumber(1)).toHaveValue('5557654321')

        // 8. The row is removed and the first row is unchanged.
        await createClientModal.removePhone(1)
        await expect(createClientModal.phoneNumber(1)).not.toBeExisting()
        await expect(createClientModal.phoneNumber(0)).toHaveValue('5551234567')

        // 9. The client is created and both numbers are saved.
        await createClientModal.setPhone(0, '5551234567', 'Cell')
        await createClientModal.addPhone(1, '5557654321', 'Office')
        await createClientModal.submit()
        await createClientModal.waitForClosed()
        await editClient.openFor('QA Phone Test')
        expect(await editClient.getPhoneDigits(0)).toBe('5551234567')
        expect(await editClient.getPhoneDigits(1)).toBe('5557654321')
    })

    it('MTQA-6767: create and cancel outcomes', async () => {
        // 1. The modal closes.
        await clientsTable.openCreateModal()
        await createClientModal.fill({ name: 'QA Create Min' })
        await createClientModal.submit()
        await createClientModal.waitForClosed()
        await expect(createClientModal.dialog).not.toBeDisplayed()

        // 2. The client appears with an initials avatar, an empty address, and an Active Case Count of 0.
        await clientsTable.search('QA Create Min')
        await expect(clientsTable.rowAvatar('QA Create Min')).toBeDisplayed()
        expect(await clientsTable.getRowAddress('QA Create Min')).toBe('')
        expect(await clientsTable.getRowCaseCount('QA Create Min')).toBe('0')

        // 3. The modal closes.
        await clientsTable.openCreateModal()
        await createClientModal.fill({
            name: 'QA Create Full',
            address: '123 Main St',
            address2: 'Suite 100',
            city: 'Springfield',
            state: 'IL',
            zip: '62701',
            url: 'https://example.com',
            phones: [{ type: 'Cell', number: '5551234567' }],
        })
        await createClientModal.submit()
        await createClientModal.waitForClosed()
        await expect(createClientModal.dialog).not.toBeDisplayed()

        // 4. The client appears with the full address on its row and an Active Case Count of 0.
        await clientsTable.search('QA Create Full')
        expect(await clientsTable.getRowAddress('QA Create Full')).toBe('123 Main St\nSuite 100\nSpringfield, IL 62701')
        expect(await clientsTable.getRowCaseCount('QA Create Full')).toBe('0')

        // 5. Every saved value, including the phone and Url, appears in the Edit view.
        await clientsTable.editRow('QA Create Full')
        await editClient.waitForOpen('QA Create Full')
        await expect(editClient.partyName).toHaveValue('QA Create Full')
        await expect(editClient.url).toHaveValue('https://example.com')
        await expect(editClient.address).toHaveValue('123 Main St')
        await expect(editClient.address2).toHaveValue('Suite 100')
        await expect(editClient.city).toHaveValue('Springfield')
        await expect(editClient.state).toHaveValue('IL')
        await expect(editClient.zip).toHaveValue('62701')
        await expect(editClient.phoneType(0)).toHaveText('Cell')
        expect(await editClient.getPhoneDigits(0)).toBe('5551234567')

        // 6. The modal closes without adding a client.
        await editClient.goToTable()
        await clientsTable.openCreateModal()
        await createClientModal.fill({ name: 'QA Create Cancel', address: '1 Cancel Way', city: 'Nowhere' })
        await createClientModal.cancel()
        await createClientModal.waitForClosed()
        await expect(createClientModal.dialog).not.toBeDisplayed()

        // 7. No "QA Create Cancel" client appears.
        await clientsTable.search('QA Create Cancel')
        await expect(clientsTable.rows).toBeElementsArrayOfSize(0)

        // 8. The modal opens with every field empty and Create disabled.
        await clientsTable.openCreateModal()
        expect(await createClientModal.areAllFieldsEmpty()).toBe(true)
        await expect(createClientModal.createButton).toBeDisabled()
    })
})
