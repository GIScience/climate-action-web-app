import {
    interceptWalkthroughORS,
    mockComputationRunState,
    mockHiWalkSearch,
    mockPluginHiWalk,
    mockPluginHiWalkComputation,
    mockPluginsList,
    mockPostPluginRun,
    mockRegionSelection
} from '../support/interceptors'
import { seedLocalStorage } from '../support/visit'

describe('walkthrough', () => {
    it('should run the walkthrough', () => {
        mockPluginsList()
        mockPluginHiWalk()
        mockComputationRunState()
        mockPostPluginRun()
        mockPluginHiWalkComputation()
        interceptWalkthroughORS()
        mockRegionSelection('ventotene_ogc_wfs.geojson')

        cy.visit('/')

        cy.wait('@getPlugins')

        cy.clickFakeUserButtonUntilGone()

        cy.get('.welcome-content .cta-tour').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '1 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.wait('@getPluginHiWalk')

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '2 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.wait('@openRouteServiceWalkthroughRequest')

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '3 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.waitForRenderComplete()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '4 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '5 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.wait('@postPluginRun', { timeout: 30000, requestTimeout: 30000 }).wait(1000)

        cy.wait('@getComputationRunState')

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '6 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.wait('@getPluginHiWalkComputation')

        cy.waitForRenderComplete()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '7 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '8 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '9 of 10')

        cy.get('.driver-popover-next-btn').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '10 of 10')

        cy.get('.driver-popover-title').should('have.text', 'Done!')
    })

    it('should run the guest walkthrough when the Bookmarks tab was last active', () => {
        mockPluginsList()
        mockPluginHiWalk()
        mockHiWalkSearch()
        mockPluginHiWalkComputation()

        cy.visit('/', { onBeforeLoad: seedLocalStorage() })

        cy.wait('@getPlugins')

        cy.get('.welcome-content .cta-tour').click()

        cy.get('.tour-choice-dialog .choice-buttons .btn-alt').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '1 of 6')

        cy.get('.driver-popover-next-btn').click()

        cy.wait('@getPluginHiWalk')

        cy.wait('@getHiWalkSearch')

        cy.get('.computations-tab.active').should('contain.text', 'Discover')

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '2 of 6')

        cy.get('.driver-popover-next-btn').click()

        cy.wait('@getPluginHiWalkComputation')

        cy.waitForRenderComplete()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '3 of 6')

        cy.get('.driver-popover-next-btn').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '4 of 6')

        cy.get('.driver-popover-next-btn').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '5 of 6')

        cy.get('.driver-popover-next-btn').click()

        cy.get('.driver-popover-progress-text').invoke('text').should('eq', '6 of 6')

        cy.get('.driver-popover-title').should('have.text', 'Done!')
    })
})
