import Base from './base.js'

/**
 * Clients / 3rd Parties table (a Fluent UI data grid: role=grid / row / gridcell).
 * Selectors confirmed against the live app with `wdio session`.
 */
class ClientsTable extends Base {
    get searchBox() { return this.byTestId('search-input') }
    // The clear (X) button has no accessible name; it is the only button next to the search input.
    get clearSearchButton() { return $('input[data-testid="search-input"] ~ button, [data-testid="search-input"] + button') }
    get infoButton() { return $('aria/information') }
    /** Popover text shown by the info button (role=note). */
    get infoNote() { return $('[role="note"]') }
    get createButton() { return this.byTestId('parties-create-button') }
    get importButton() { return this.byTestId('parties-import-button') }
    get adminActionsButton() { return this.byTestId('parties-admin-actions-button') }
    get selectAllCheckbox() { return $('input[aria-label="Select all rows"]') }
    /** Bulk Delete button, only present while at least one row is selected. */
    get bulkDeleteButton() { return this.byTestId('parties-delete-selected-button') }
    get headerRow() { return $('[role="grid"] [role="row"]') }
    /** Data rows only (the header row has no "Select case" checkbox). */
    get rows() { return $$('[role="row"]:has([aria-label="Select case"])') }

    columnHeader(column) { return $(`role/button[name="${column}"]`) }
    /** aria-sort of a column header: "none", "ascending" or "descending". */
    async sortState(column) {
        return this.columnHeader(column).parentElement().getAttribute('aria-sort')
    }

    /** Row whose avatar label (the client name) equals the given name exactly. */
    rowByName(name) {
        return $(`[role="row"]:has([role="img"][aria-label="${this.cssEscape(name)}"])`)
    }

    async open() {
        await super.open('/account/clientsParties')
        await this.searchBox.waitForDisplayed()
    }

    async search(text) { await this.searchBox.setValue(text) }
    async clearSearch() { await this.clearSearchButton.click() }
    async sortBy(column) { await this.columnHeader(column).click() }

    async selectRow(name) { await this.rowByName(name).$('input[aria-label="Select case"]').click() }
    async selectAll() { await this.selectAllCheckbox.click() }
    async isRowSelected(name) { return (await this.rowByName(name).getAttribute('aria-selected')) === 'true' }

    async openRowMenu(name) { await this.rowByName(name).$('role/button[name="More items"]').click() }

    async editRow(name) {
        await this.openRowMenu(name)
        await $('role/menuitem[name="Edit"]').click()
    }

    /** Opens the row's delete prompt without confirming it. Only QA records are allowed. */
    async deleteRow(name) {
        this.assertQaName(name)
        await this.openRowMenu(name)
        await $('role/menuitem[name="Delete"]').click()
        await this.confirmDialog.waitForDisplayed()
    }

    /** Opens the delete prompt for any row, so a test can cancel it (MTQA-6763, client with active cases). */
    async openDeletePromptForCancel(name) {
        await this.openRowMenu(name)
        await $('role/menuitem[name="Delete"]').click()
        await this.confirmDialog.waitForDisplayed()
    }

    /** Opens the bulk delete prompt for the current selection. Callers must have selected QA rows only. */
    async openBulkDelete() {
        await this.bulkDeleteButton.click()
        await this.confirmDialog.waitForDisplayed()
    }

    async confirmDelete() { await this.confirmYes.click(); await this.confirmDialog.waitForDisplayed({ reverse: true }) }
    async cancelDelete() { await this.confirmNo.click(); await this.confirmDialog.waitForDisplayed({ reverse: true }) }

    async getRowCount() { return (await this.rows).length }

    /** Cell text for every data row, in display order: [{ name, address, count }]. */
    async getRowData() {
        return browser.execute(() =>
            [...document.querySelectorAll('[role="row"]')]
                .filter((r) => r.querySelector('[aria-label="Select case"]'))
                .map((r) => {
                    const cells = [...r.querySelectorAll('[role="gridcell"]')]
                    return {
                        name: cells[1]?.querySelector('[role="img"]')?.getAttribute('aria-label') ?? cells[1]?.innerText.trim() ?? '',
                        address: cells[2]?.innerText.trim() ?? '',
                        count: cells[3]?.innerText.trim() ?? '',
                    }
                }),
        )
    }

    async getNames() { return (await this.getRowData()).map((r) => r.name) }
}

export default new ClientsTable()
