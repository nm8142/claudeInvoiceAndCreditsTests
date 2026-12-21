import login from '../pageobjects/login.js'
import clientsTable from '../pageobjects/clients-table.js'
import editClient from '../pageobjects/edit-client.js'
import casesList from '../pageobjects/cases-list.js'

describe('Clients / 3rd Parties table', () => {
    before(async () => {
        await login.login()
        await clientsTable.deleteClientsNamed('QA Sort Test', 'QA Sort Dup', 'QA Search Acme Corp*', 'QA Bulk 1', 'QA Bulk 2', 'QA Bulk 3', 'QA Row Menu')
    })

    after(async () => {
        await clientsTable.deleteClientsNamed('QA Sort Test', 'QA Sort Dup', 'QA Search Acme Corp*', 'QA Bulk 1', 'QA Bulk 2', 'QA Bulk 3', 'QA Row Menu')
    })

    beforeEach(async () => {
        await clientsTable.open()
    })

    it('MTQA-6758: default display and columns', async () => {
        // 1. The Clients / 3rd Parties page loads and the table lists clients.
        await expect(clientsTable.firstRow).toBeDisplayed()

        // 2. A select-all checkbox and the Name, Address, and Active Case Count headers appear.
        await clientsTable.hoverHeader()
        await expect(clientsTable.selectAllCheckboxBox).toBeDisplayed()
        await expect(clientsTable.columnHeader('Name')).toBeDisplayed()
        await expect(clientsTable.columnHeader('Address')).toBeDisplayed()
        await expect(clientsTable.columnHeader('Active Case Count')).toBeDisplayed()

        // 3. A client with a full address and active cases shows every part of the row.
        await clientsTable.rememberFirstClientWithAddressAndActiveCases()
        await clientsTable.hoverRememberedRow()
        await expect(clientsTable.rememberedRowCheckboxBox).toBeDisplayed()
        await expect(clientsTable.rememberedRowAvatar).toBeDisplayed()
        expect(await clientsTable.getRememberedAddressLineCount()).toBeGreaterThan(0)
        expect(await clientsTable.getRememberedAddressLineCount()).toBeLessThanOrEqual(3)
        expect(clientsTable.remembered.count).toBeGreaterThan(0)
        await expect(clientsTable.rememberedRowMenuButton).toBeDisplayed()

        // 4. A client with no address has an empty Address cell and an intact row.
        await clientsTable.rememberFirstClientWithNoAddress()
        expect(await clientsTable.getRowAddress(clientsTable.remembered.name)).toBe('')
        await clientsTable.hoverRememberedRow()
        await expect(clientsTable.rememberedRowCheckboxBox).toBeDisplayed()
        await expect(clientsTable.rememberedRowAvatar).toBeDisplayed()
        await expect(clientsTable.rememberedRowMenuButton).toBeDisplayed()

        // 5. The Active Case Count matches the number of cases linked to the client.
        await clientsTable.rememberFirstClientWithAddressAndActiveCases()
        expect(await casesList.countCasesRetainedBy(clientsTable.remembered.name)).toBe(clientsTable.remembered.count)

        // 6. The Search box and the Create, Import, and Admin Actions buttons appear above the table.
        await clientsTable.open()
        await expect(clientsTable.searchBox).toHaveAttribute('placeholder', 'Search Clients/3rd Parties...')
        await expect(clientsTable.createButton).toBeDisplayed()
        await expect(clientsTable.importButton).toBeDisplayed()
        await expect(clientsTable.adminActionsButton).toBeDisplayed()

        // 7. The table scrolls inside its card and the header row stays visible.
        expect(await clientsTable.isTableScrollable()).toBe(true)
        expect(await clientsTable.scrollTableToBottom()).toBeGreaterThan(0)
        expect(await clientsTable.isHeaderRowInView()).toBe(true)
    })

    it('MTQA-6759: sort by name column', async () => {
        await clientsTable.createClient({ name: 'QA Sort Test' })
        await clientsTable.createClient({ name: 'QA Sort Dup', city: 'Alpha' })
        await clientsTable.createClient({ name: 'QA Sort Dup', city: 'Zulu' })

        // 1. The sort is applied.
        await clientsTable.sortBy('Name')
        expect(await clientsTable.getSortDirection('Name')).toBe('ascending')

        // 2. A direction arrow appears on Name only and the rows are in ascending order. Blank names and
        //    names that start with special characters or digits come first, and letters ignore case.
        expect(await clientsTable.getSortedColumns()).toEqual(['Name'])
        expect(await clientsTable.areNamesSorted('ascending')).toBe(true)
        await clientsTable.rememberOrderOfRowsNamed('QA Sort Dup')

        // 3. The sort reverses.
        await clientsTable.sortBy('Name')
        expect(await clientsTable.getSortDirection('Name')).toBe('descending')

        // 4. The arrow changes direction and the rows are in descending order.
        expect(await clientsTable.getSortedColumns()).toEqual(['Name'])
        expect(await clientsTable.areNamesSorted('descending')).toBe(true)

        // 6. (first check) Rows with the same name keep their relative order after the reverse.
        expect(await clientsTable.isOrderOfRowsNamedUnchanged('QA Sort Dup')).toBe(true)

        // 5. A third click returns to a consistent order and the arrow matches it.
        await clientsTable.sortBy('Name')
        expect(await clientsTable.getSortDirection('Name')).toBe('ascending')
        expect(await clientsTable.areNamesSorted('ascending')).toBe(true)

        // 6. Rows with the same name keep the same relative order after each sort.
        expect(await clientsTable.isOrderOfRowsNamedUnchanged('QA Sort Dup')).toBe(true)

        // 7. The results stay sorted while filtered, and the full list is still sorted after the search is cleared.
        await clientsTable.search('QA Sort')
        await expect(clientsTable.rowByName('QA Sort Test')).toBeDisplayed()
        expect(await clientsTable.areNamesSorted('ascending')).toBe(true)
        await clientsTable.clearSearch()
        expect(await clientsTable.getRowCount()).toBeGreaterThan(20)
        expect(await clientsTable.getSortDirection('Name')).toBe('ascending')
        expect(await clientsTable.areNamesSorted('ascending')).toBe(true)

        // 8. The row is removed and the remaining rows stay sorted.
        await clientsTable.deleteRow('QA Sort Test')
        await clientsTable.confirmDelete()
        await expect(clientsTable.rowByName('QA Sort Test')).not.toBeExisting()
        expect(await clientsTable.areNamesSorted('ascending')).toBe(true)
    })

    it('MTQA-6760: sort by address and active case count columns', async () => {
        // 1. The sort is applied.
        await clientsTable.sortBy('Address')
        expect(await clientsTable.getSortDirection('Address')).toBe('ascending')

        // 2. The arrow is on Address only, empty addresses are grouped at one end, and the rest ascend.
        expect(await clientsTable.getSortedColumns()).toEqual(['Address'])
        expect(await clientsTable.areEmptyAddressesGrouped('start')).toBe(true)
        expect(await clientsTable.areAddressesSorted('ascending')).toBe(true)

        // 3. The sort reverses.
        await clientsTable.sortBy('Address')
        expect(await clientsTable.getSortDirection('Address')).toBe('descending')

        // 4. The empty addresses move to the opposite end and the rest descend.
        expect(await clientsTable.areEmptyAddressesGrouped('end')).toBe(true)
        expect(await clientsTable.areAddressesSorted('descending')).toBe(true)

        // 5. The sort moves to the Active Case Count column.
        await clientsTable.sortBy('Active Case Count')
        expect(await clientsTable.getSortDirection('Active Case Count')).toBe('ascending')

        // 6. The arrow leaves Address and appears on Active Case Count only; counts ascend numerically.
        expect(await clientsTable.getSortedColumns()).toEqual(['Active Case Count'])
        expect(await clientsTable.getSortDirection('Address')).toBe('none')
        expect(await clientsTable.areCountsSorted('ascending')).toBe(true)

        // 7. The sort reverses.
        await clientsTable.sortBy('Active Case Count')
        expect(await clientsTable.getSortDirection('Active Case Count')).toBe('descending')

        // 8. The counts are in descending numeric order.
        expect(await clientsTable.areCountsSorted('descending')).toBe(true)
    })

    it('MTQA-6761: search', async () => {
        await clientsTable.createClient({ name: 'QA Search Acme Corp*' })

        // 1. A message explains which fields are searched.
        expect(await clientsTable.getInfoText()).toBe('Search clients and 3rd parties by name.')

        // 2. The table filters to clients that match the partial text.
        await clientsTable.search('Acme')
        await expect(clientsTable.rowByName('QA Search Acme Corp*')).toBeDisplayed()
        expect(await clientsTable.doAllRowsContain('Acme')).toBe(true)

        // 3. The same clients appear in lowercase, so the search is not case sensitive.
        await clientsTable.search('acme corp')
        await expect(clientsTable.rowByName('QA Search Acme Corp*')).toBeDisplayed()
        expect(await clientsTable.doAllRowsContain('acme corp')).toBe(true)

        // 4. Leading and trailing spaces are ignored.
        await clientsTable.search('  Acme  ')
        await expect(clientsTable.rowByName('QA Search Acme Corp*')).toBeDisplayed()
        expect(await clientsTable.doAllRowsContain('Acme')).toBe(true)

        // 5. Clients that contain the special character appear and the page does not error.
        await clientsTable.search('*')
        await expect(clientsTable.rowByName('QA Search Acme Corp*')).toBeDisplayed()
        expect(await clientsTable.doAllRowsContain('*')).toBe(true)

        // 6. No rows are listed. (The app shows no empty-state message; see the report.)
        await clientsTable.search('zzzzqqq')
        await expect(clientsTable.rows).toBeElementsArrayOfSize(0)

        // 7. The Search box clears and the full list returns.
        await clientsTable.clearSearch()
        await expect(clientsTable.searchBox).toHaveValue('')
        expect(await clientsTable.getRowCount()).toBeGreaterThan(20)

        // 8. The matching rows stay in sorted order.
        await clientsTable.sortBy('Name')
        await clientsTable.search('Acme')
        await expect(clientsTable.rowByName('QA Search Acme Corp*')).toBeDisplayed()
        expect(await clientsTable.areNamesSorted('ascending')).toBe(true)
    })

    it('MTQA-6762: row selection and bulk delete', async () => {
        await clientsTable.createClientsNamed('QA Bulk 1', 'QA Bulk 2', 'QA Bulk 3')
        await clientsTable.open()
        await clientsTable.rememberRowsOfNonQaClients()
        await clientsTable.search('QA Bulk')

        // 1. The row is highlighted and a bulk Delete toolbar appears.
        await clientsTable.selectRow('QA Bulk 1')
        expect(await clientsTable.areRowsSelected('QA Bulk 1')).toBe(true)
        await expect(clientsTable.bulkDeleteButton).toBeDisplayed()

        // 2. All three rows are highlighted and the toolbar stays visible.
        await clientsTable.selectRows('QA Bulk 2', 'QA Bulk 3')
        expect(await clientsTable.areRowsSelected('QA Bulk 1', 'QA Bulk 2', 'QA Bulk 3')).toBe(true)
        await expect(clientsTable.bulkDeleteButton).toBeDisplayed()

        // 3. The highlights and the toolbar disappear.
        await clientsTable.selectRows('QA Bulk 1', 'QA Bulk 2', 'QA Bulk 3')
        expect(await clientsTable.areNoRowsSelected()).toBe(true)
        await expect(clientsTable.bulkDeleteButton).not.toBeDisplayed()

        // 4. Select-all selects every row, and clearing it deselects every row and hides the toolbar.
        await clientsTable.selectAll()
        expect(await clientsTable.areAllRowsSelected()).toBe(true)
        await clientsTable.selectAll()
        expect(await clientsTable.areNoRowsSelected()).toBe(true)
        await expect(clientsTable.bulkDeleteButton).not.toBeDisplayed()

        // 5. A delete prompt appears.
        await clientsTable.selectRows('QA Bulk 1', 'QA Bulk 2', 'QA Bulk 3')
        await clientsTable.openBulkDelete()
        await expect(clientsTable.confirmDialog).toBeDisplayed()

        // 6. The prompt closes and all three clients remain selected and listed.
        await clientsTable.cancelDelete()
        await expect(clientsTable.confirmDialog).not.toBeDisplayed()
        await expect(clientsTable.rowByName('QA Bulk 1')).toBeDisplayed()
        await expect(clientsTable.rowByName('QA Bulk 2')).toBeDisplayed()
        await expect(clientsTable.rowByName('QA Bulk 3')).toBeDisplayed()
        expect(await clientsTable.areRowsSelected('QA Bulk 1', 'QA Bulk 2', 'QA Bulk 3')).toBe(true)

        // 7. The three clients are removed, all other clients are unchanged, and the toolbar is hidden.
        await clientsTable.openBulkDelete()
        await clientsTable.confirmBulkDelete()
        await expect(clientsTable.rowByName('QA Bulk 1')).not.toBeExisting()
        await expect(clientsTable.rowByName('QA Bulk 2')).not.toBeExisting()
        await expect(clientsTable.rowByName('QA Bulk 3')).not.toBeExisting()
        await expect(clientsTable.bulkDeleteButton).not.toBeDisplayed()
        await clientsTable.clearSearch()
        expect(await clientsTable.areRowsOfNonQaClientsUnchanged()).toBe(true)

        // 8. No "QA Bulk" clients appear after a reload.
        await clientsTable.reload()
        await clientsTable.search('QA Bulk')
        await expect(clientsTable.rows).toBeElementsArrayOfSize(0)
    })

    it('MTQA-6763: row menu edit and delete', async () => {
        await clientsTable.createClient({ name: 'QA Row Menu' })
        await clientsTable.open()
        await clientsTable.rememberRowsOfNonQaClients()
        await clientsTable.search('QA Row Menu')

        // 1. The menu opens with Edit and Delete options.
        await clientsTable.openRowMenu('QA Row Menu')
        await expect(clientsTable.rowMenuEditItem).toBeDisplayed()
        await expect(clientsTable.rowMenuDeleteItem).toBeDisplayed()

        // 2. The Edit view opens for "QA Row Menu".
        await clientsTable.rowMenuEditItem.click()
        await editClient.waitForOpen('QA Row Menu')
        expect(await editClient.getHeadingText()).toBe('Edit - QA Row Menu')

        // 3. The table appears again with "QA Row Menu" listed.
        await editClient.goToTable()
        await expect(clientsTable.searchBox).toBeDisplayed()
        await expect(clientsTable.rowByName('QA Row Menu')).toBeDisplayed()

        // 4. A prompt asks you to confirm the deletion.
        await clientsTable.deleteRow('QA Row Menu')
        await expect(clientsTable.confirmDialog).toBeDisplayed()

        // 5. The prompt closes and the client remains in the table.
        await clientsTable.cancelDelete()
        await expect(clientsTable.confirmDialog).not.toBeDisplayed()
        await expect(clientsTable.rowByName('QA Row Menu')).toBeDisplayed()

        // 6. Only "QA Row Menu" is removed and all other rows are unchanged.
        await clientsTable.deleteRow('QA Row Menu')
        await clientsTable.confirmDelete()
        await expect(clientsTable.rowByName('QA Row Menu')).not.toBeExisting()
        await clientsTable.open()
        expect(await clientsTable.areRowsOfNonQaClientsUnchanged()).toBe(true)

        // 7. A prompt asks you to confirm before a client with active cases is deleted.
        await clientsTable.rememberFirstClientWithActiveCases()
        await clientsTable.openDeletePromptForRememberedClient()
        await expect(clientsTable.confirmDialog).toBeDisplayed()

        // 8. The client with active cases remains in the table. The prompt is canceled, never confirmed.
        await clientsTable.cancelDelete()
        await expect(clientsTable.confirmDialog).not.toBeDisplayed()
        await expect(clientsTable.rememberedRow).toBeDisplayed()
    })
})
