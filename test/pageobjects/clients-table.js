import Base from './base.js'
import createClientModal from './create-client-modal.js'

/**
 * Clients / 3rd Parties table (a Fluent UI data grid: role=grid / row / gridcell).
 * Selectors confirmed against the live app with `wdio session`.
 *
 * The specs may not contain variables or loops, so anything that needs state or iteration lives here:
 * "remember..." methods keep a value for a later check, and "are/is..." methods return booleans.
 */
class ClientsTable extends Base {
    /** The client picked by the last remember...() call: { name, address, count }. */
    remembered = { name: '', address: '', count: 0 }
    rememberedOrder = []
    rememberedPlainRows = []

    get searchBox() { return this.byTestId('search-input') }
    // The clear (X) button has no accessible name; it is the only button inside the search field.
    get clearSearchButton() { return this.searchBox.parentElement().$('button') }
    get infoButton() { return $('aria/information') }
    /** Popover text shown by the info button (role=note). */
    get infoNote() { return $('[role="note"]') }
    get createButton() { return this.byTestId('parties-create-button') }
    get importButton() { return this.byTestId('parties-import-button') }
    get adminActionsButton() { return this.byTestId('parties-admin-actions-button') }
    // Fluent UI fades the checkboxes in on hover. Clicks go to the (transparent) native <input> on top;
    // the box drawn next to it is what a user sees, so check visibility on the box after hovering.
    get selectAllCheckbox() { return $('input[aria-label="Select all rows"]') }
    get selectAllCheckboxBox() { return this.selectAllCheckbox.parentElement().$('[aria-hidden="true"]') }
    /** Bulk Delete button, only present while at least one row is selected. */
    get bulkDeleteButton() { return this.byTestId('parties-delete-selected-button') }
    get rowMenuEditItem() { return $('role/menuitem[name="Edit"]') }
    get rowMenuDeleteItem() { return $('role/menuitem[name="Delete"]') }
    /** Data rows only (the header row has no "Select case" checkbox). */
    get rows() { return $$('[role="row"]:has([aria-label="Select case"])') }
    get firstRow() { return this.rows[0] }

    columnHeader(column) { return $(`role/button[name="${column}"]`) }

    /** Row whose avatar label (the client name) equals the given name exactly. */
    rowByName(name) {
        return $(`[role="row"]:has([role="img"][aria-label="${this.cssEscape(name)}"])`)
    }

    /** First of several rows with the same name (the table allows duplicate names). */
    firstRowNamed(name) {
        return $$(`[role="row"]:has([role="img"][aria-label="${this.cssEscape(name)}"])`)[0]
    }

    rowCheckbox(name) { return this.rowByName(name).$('input[aria-label="Select case"]') }
    rowCheckboxBox(name) { return this.rowCheckbox(name).parentElement().$('[aria-hidden="true"]') }
    rowAvatar(name) { return this.rowByName(name).$('[role="img"]') }
    rowMenuButton(name) { return this.rowByName(name).$('role/button[name="More items"]') }

    get rememberedRow() { return this.rowByName(this.remembered.name) }
    get rememberedRowCheckbox() { return this.rowCheckbox(this.remembered.name) }
    get rememberedRowCheckboxBox() { return this.rowCheckboxBox(this.remembered.name) }
    get rememberedRowAvatar() { return this.rowAvatar(this.remembered.name) }
    get rememberedRowMenuButton() { return this.rowMenuButton(this.remembered.name) }

    // --- Hovering (reveals the checkboxes) ----------------------------------------------------------------

    async hoverHeader() { await this.columnHeader('Name').moveTo() }
    async hoverRow(name) { await this.rowByName(name).moveTo() }
    async hoverRememberedRow() { await this.rowByName(this.remembered.name).moveTo() }

    // --- Opening, loading and reloading -------------------------------------------------------------------

    async waitForTable() {
        await this.searchBox.waitForDisplayed()
        await browser.waitUntil(async () => (await this.getRowCount()) > 0, { timeoutMsg: 'The clients table has no rows.' })
    }

    async open() {
        await super.open('/account/clientsParties')
        // The app is a single page: opening the same URL while the Edit view is showing changes nothing, and a
        // reload can land on the dashboard, so use the Clients link in the navigation.
        if (!(await this.searchBox.isDisplayed())) await this.clientsNavLink.click()
        await this.waitForTable()
    }

    get clientsNavLink() { return this.byTestId('vert-nav-clients-parties') }

    /** Reloads the page. The app always comes back on the table, whatever view was open. */
    async reload() {
        await browser.refresh()
        await this.clientsNavLink.waitForExist({ timeout: 30000 })
        if (!(await this.searchBox.isDisplayed())) await this.clientsNavLink.click()
        await this.waitForTable()
    }

    /** Waits until the number of rows stops changing (search and delete update the table asynchronously). */
    async waitForRowsToSettle() {
        let previous
        await browser.waitUntil(async () => {
            const current = await this.getRowCount()
            const settled = current === previous
            previous = current
            return settled
        }, { interval: 500, timeoutMsg: 'The table rows kept changing.' })
    }

    // --- Search -------------------------------------------------------------------------------------------

    async search(text) {
        await this.setValue(this.searchBox, text)
        await this.waitForRowsToSettle()
    }

    async clearSearch() {
        await this.clearSearchButton.click()
        await this.waitForRowsToSettle()
    }

    /** Opens the info popover, returns its text and closes it again. */
    async getInfoText() {
        await this.infoButton.click()
        await this.infoNote.waitForDisplayed()
        await browser.waitUntil(async () => (await this.infoNote.getText()) !== '', { timeoutMsg: 'The info popover is empty.' })
        const text = await this.infoNote.getText()
        await browser.keys('Escape')
        return text
    }

    /** True when every listed row contains the text (name or address; the search also matches addresses). */
    async doAllRowsContain(text) {
        const rowTexts = await this.getRowTexts()
        return rowTexts.every((rowText) => rowText.toLowerCase().includes(text.trim().toLowerCase()))
    }

    // --- Sorting ------------------------------------------------------------------------------------------

    async sortBy(column) { await this.columnHeader(column).click() }

    /** aria-sort of a column header: "none", "ascending" or "descending". */
    async getSortDirection(column) {
        return this.columnHeader(column).parentElement().getAttribute('aria-sort')
    }

    /** Names of the column headers that currently show a sort arrow. */
    async getSortedColumns() {
        return browser.execute(() =>
            [...document.querySelectorAll('[role="columnheader"]')]
                .filter((header) => ['ascending', 'descending'].includes(header.getAttribute('aria-sort')))
                .map((header) => header.innerText.trim()))
    }

    /** Case-insensitive order (lowercase first on ties); blanks, punctuation and digits come before letters. */
    async areNamesSorted(direction) {
        return this.isOrdered(await this.getNames(), (a, b) => a.localeCompare(b), direction)
    }

    /** Orders by the first address line. */
    async areAddressesSorted(direction) {
        return this.isOrdered(await this.getAddressKeys(), (a, b) => a.localeCompare(b), direction)
    }

    async areCountsSorted(direction) {
        return this.isOrdered(await this.getCounts(), (a, b) => a - b, direction)
    }

    /** True when all rows with an empty first address line are together at the 'start' or 'end' of the table. */
    async areEmptyAddressesGrouped(position) {
        const keys = await this.getAddressKeys()
        const emptyCount = keys.filter((key) => key === '').length
        const empties = position === 'start' ? keys.slice(0, emptyCount) : keys.slice(keys.length - emptyCount)
        return empties.every((key) => key === '')
    }

    /** Remembers the relative order of the rows named `name` so a later sort can be checked for stability. */
    async rememberOrderOfRowsNamed(name) {
        this.rememberedOrder = (await this.getRowData()).filter((row) => row.name === name).map((row) => `${row.address}|${row.count}`)
    }

    async isOrderOfRowsNamedUnchanged(name) {
        const order = (await this.getRowData()).filter((row) => row.name === name).map((row) => `${row.address}|${row.count}`)
        return JSON.stringify(order) === JSON.stringify(this.rememberedOrder)
    }

    // --- Selection ----------------------------------------------------------------------------------------

    async selectRow(name) { await this.rowCheckbox(name).click() }

    async selectRows(...names) {
        for (const name of names) await this.selectRow(name)
    }

    async selectAll() { await this.selectAllCheckbox.click() }

    async isRowSelected(name) { return (await this.rowByName(name).getAttribute('aria-selected')) === 'true' }

    async areRowsSelected(...names) {
        const states = await Promise.all(names.map((name) => this.isRowSelected(name)))
        return states.every(Boolean)
    }

    async areNoRowsSelected() { return (await this.getSelectedNames()).length === 0 }

    async areAllRowsSelected() {
        return (await this.getSelectedNames()).length === (await this.getRowCount())
    }

    async getSelectedNames() {
        return browser.execute(() =>
            [...document.querySelectorAll('[role="row"][aria-selected="true"]')]
                .filter((row) => row.querySelector('[aria-label="Select case"]'))
                .map((row) => row.querySelector('[role="img"]').getAttribute('aria-label')))
    }

    // --- Row menu and delete ------------------------------------------------------------------------------

    async openRowMenu(name) { await this.rowMenuButton(name).click() }

    async editRow(name) {
        await this.openRowMenu(name)
        await this.rowMenuEditItem.click()
    }

    /** Opens the row's delete prompt without confirming it. Only QA records are allowed. */
    async deleteRow(name) {
        this.assertQaName(name)
        await this.openRowMenu(name)
        await this.rowMenuDeleteItem.click()
        await this.confirmDialog.waitForDisplayed()
    }

    /** Opens the delete prompt for the remembered client so the test can cancel it. Never confirm this one. */
    async openDeletePromptForRememberedClient() {
        await this.openRowMenu(this.remembered.name)
        await this.rowMenuDeleteItem.click()
        await this.confirmDialog.waitForDisplayed()
    }

    /** Opens the bulk delete prompt for the selected rows. */
    async openBulkDelete() {
        await this.bulkDeleteButton.click()
        await this.confirmDialog.waitForDisplayed()
    }

    /** Confirms a single-row delete, but only when the prompt names a QA client. */
    async confirmDelete() {
        const prompt = await this.confirmDialog.getText()
        if (!prompt.includes('party QA ')) throw new Error(`Refusing to confirm a delete that is not for a QA client: "${prompt}"`)
        await this.confirmYes.click()
        await this.confirmDialog.waitForDisplayed({ reverse: true })
        await this.waitForRowsToSettle()
    }

    /** Confirms the bulk delete, but only when every selected row is a QA client. */
    async confirmBulkDelete() {
        const selected = await this.getSelectedNames()
        if (selected.length === 0 || !selected.every((name) => name.startsWith('QA '))) {
            throw new Error(`Refusing to confirm a bulk delete for: ${JSON.stringify(selected)}`)
        }
        await this.confirmYes.click()
        await this.confirmDialog.waitForDisplayed({ reverse: true })
        await this.waitForRowsToSettle()
    }

    async cancelDelete() {
        await this.confirmNo.click()
        await this.confirmDialog.waitForDisplayed({ reverse: true })
    }

    // --- Test data ----------------------------------------------------------------------------------------

    async openCreateModal() {
        await this.createButton.click()
        await createClientModal.waitForOpen()
    }

    /** Creates a client through the Create modal. `data` is { name, address, address2, city, state, zip, url, phones }. */
    async createClient(data) {
        await this.open()
        await this.openCreateModal()
        await createClientModal.fill(data)
        await createClientModal.submit()
        await createClientModal.waitForClosed()
        await this.waitForRowsToSettle()
    }

    /** Creates one minimal client (name only) per name. */
    async createClientsNamed(...names) {
        for (const name of names) await this.createClient({ name })
    }

    /** Deletes every client with exactly these names. Refuses names that do not start with "QA ". */
    async deleteClientsNamed(...names) {
        await this.open()
        for (const name of names) {
            this.assertQaName(name)
            await this.search(name)
            while ((await this.countRowsNamed(name)) > 0) {
                await this.firstRowNamed(name).$('role/button[name="More items"]').click()
                await this.rowMenuDeleteItem.click()
                await this.confirmDialog.waitForDisplayed()
                await this.confirmDelete()
            }
        }
        await this.search('')
    }

    async countRowsNamed(name) {
        return (await this.getNames()).filter((rowName) => rowName === name).length
    }

    // --- Remembering clients from the shared data ---------------------------------------------------------

    /** Remembers the first client with a unique name, an address and at least one active case. */
    async rememberFirstClientWithAddressAndActiveCases() {
        await this.#remember((row) => row.address.trim() !== '' && row.count > 0)
    }

    async rememberFirstClientWithNoAddress() {
        await this.#remember((row) => row.address.trim() === '')
    }

    async rememberFirstClientWithActiveCases() {
        await this.#remember((row) => row.count > 0)
    }

    async #remember(matches) {
        const rows = await this.getRowData()
        const unique = rows.filter((row) => rows.filter((other) => other.name === row.name).length === 1)
        const found = unique.find(matches)
        if (!found) throw new Error('No client in the table matches the data this test needs.')
        this.remembered = { name: found.name, address: found.address, count: found.count }
    }

    /** Remembers every client whose name does not start with "QA " (the shared data the tests must not change). */
    async rememberRowsOfNonQaClients() {
        this.rememberedPlainRows = await this.#getNonQaRows()
    }

    async areRowsOfNonQaClientsUnchanged() {
        return JSON.stringify(await this.#getNonQaRows()) === JSON.stringify(this.rememberedPlainRows)
    }

    async #getNonQaRows() {
        return (await this.getRowData())
            .filter((row) => !row.name.startsWith('QA '))
            .map((row) => `${row.name}|${row.address}|${row.count}`)
            .sort()
    }

    // --- Layout -------------------------------------------------------------------------------------------

    /** True when the table body scrolls inside its card while the page itself does not scroll. */
    async isTableScrollable() {
        return browser.execute(() => {
            const body = [...document.querySelectorAll('[role="rowgroup"]')].find((group) => group.scrollHeight > group.clientHeight + 5)
            return Boolean(body) && document.documentElement.scrollHeight <= window.innerHeight + 1
        })
    }

    /** Scrolls the table body to the bottom and returns how far it scrolled. */
    async scrollTableToBottom() {
        return browser.execute(() => {
            const body = [...document.querySelectorAll('[role="rowgroup"]')].find((group) => group.scrollHeight > group.clientHeight + 5)
            body.scrollTop = body.scrollHeight
            return body.scrollTop
        })
    }

    async isHeaderRowInView() {
        return browser.execute(() => {
            const rect = document.querySelector('[role="row"]').getBoundingClientRect()
            return rect.top >= 0 && rect.bottom <= window.innerHeight
        })
    }

    // --- Reading the table --------------------------------------------------------------------------------

    async getRowCount() { return (await this.rows).length }

    /** Cell text for every data row, in display order: [{ name, address, count }] (address keeps its line breaks). */
    async getRowData() {
        return browser.execute(() =>
            [...document.querySelectorAll('[role="row"]')]
                .filter((row) => row.querySelector('[aria-label="Select case"]'))
                .map((row) => {
                    const cells = [...row.querySelectorAll('[role="gridcell"]')]
                    return {
                        name: cells[1].querySelector('[role="img"]')?.getAttribute('aria-label') ?? cells[1].innerText.trim(),
                        address: cells[2].innerText,
                        count: Number(cells[3].innerText.trim()),
                    }
                }))
    }

    async getRowTexts() {
        return browser.execute(() =>
            [...document.querySelectorAll('[role="row"]')]
                .filter((row) => row.querySelector('[aria-label="Select case"]'))
                .map((row) => row.innerText.replace(/\s+/g, ' ').trim()))
    }

    async getNames() { return (await this.getRowData()).map((row) => row.name) }
    async getCounts() { return (await this.getRowData()).map((row) => row.count) }
    async getAddressKeys() { return (await this.getRowData()).map((row) => row.address.split('\n')[0].trim()) }

    /** The address cell text of one row ('' when the client has no address). */
    async getRowAddress(name) {
        return this.rowByName(name).$$('[role="gridcell"]')[2].getText()
    }

    async getRowCaseCount(name) {
        return this.rowByName(name).$$('[role="gridcell"]')[3].getText()
    }

    /** Number of address lines shown for the remembered client. */
    async getRememberedAddressLineCount() {
        return this.remembered.address.split('\n').filter((line) => line.trim() !== '').length
    }
}

export default new ClientsTable()
