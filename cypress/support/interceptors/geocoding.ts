import { cypressEnvironment } from '../cypress-environment'

export const interceptSearchORS = () => {
    cy.intercept(`${cypressEnvironment.geocodeUrl}/autocomplete?*`, {
        fixture: 'berlin_ors_autocomplete.json'
    }).as('openRouteServiceSearchRequest')
}

export const interceptWalkthroughORS = () => {
    cy.intercept(`${cypressEnvironment.geocodeUrl}/autocomplete?*`, {
        fixture: 'ventotene_ors_autocomplete.json'
    }).as('openRouteServiceWalkthroughRequest')
}
