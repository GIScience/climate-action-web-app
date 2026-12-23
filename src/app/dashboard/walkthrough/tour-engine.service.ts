import { Injectable, inject } from '@angular/core'
import { MatDialog } from '@angular/material/dialog'
import { Router } from '@angular/router'
import { TranslocoService } from '@jsverse/transloco'
import type { Driver } from 'driver.js'
import { firstValueFrom, take } from 'rxjs'
import { AppwriteService } from '../../auth/appwrite.service'
import { StorageService } from '../../storage.service'
import { parseUtcTimestamp } from '../computations-index/computation-format.utils'
import { DashboardService } from '../dashboard.service'
import { TourChoice, TourChoiceDialogComponent } from './tour-choice-dialog.component'
import { TourStepsService } from './tour-steps.service'
import { ExtendedDriveStep } from './tour.interfaces'

@Injectable({
    providedIn: 'root'
})
export class TourEngine {
    private dashboardService = inject(DashboardService)
    private appwriteService = inject(AppwriteService)
    private dialog = inject(MatDialog)
    private tourStepsService = inject(TourStepsService)
    private storageService = inject(StorageService)
    private translocoService = inject(TranslocoService)
    private router = inject(Router)

    private driverObj: Driver | null = null
    private currentSteps: ExtendedDriveStep[] = []
    private driverInitPromise: Promise<void>

    private fullTourStartedAt: number | null = null

    constructor() {
        this.driverInitPromise = this.loadDriver()
        this.translocoService.langChanges$.subscribe(lang => {
            this.driverInitPromise = this.loadDriver(lang)
        })
    }

    async initializeTour() {
        const isAuthenticated = await this.checkAuthentication()

        if (!isAuthenticated) {
            this.presentTourOptions()
        } else {
            if (this.storageService.getPendingTourState()) {
                this.storageService.clearTourAfterLoginFlag()
            }
            await this.startFullTour()
        }
    }

    async checkForPendingTour() {
        setTimeout(async () => {
            if (!this.storageService.getPendingTourState()) return

            if (await this.appwriteService.initialLogin) {
                this.storageService.clearTourAfterLoginFlag()
                await this.startFullTour()
            }
        }, 1000)
    }

    private async checkAuthentication(): Promise<boolean> {
        const currentUser = this.appwriteService._user.value
        if (currentUser) {
            return true
        }

        return await this.appwriteService.tryToLogin()
    }

    private presentTourOptions() {
        const dialogRef = this.dialog.open(TourChoiceDialogComponent, {
            width: '550px',
            autoFocus: false
        })

        dialogRef.afterClosed().subscribe((choice: TourChoice) => {
            switch (choice) {
                case TourChoice.LOGIN:
                    this.storageService.setTourAfterLoginFlag(true)
                    break
                case TourChoice.GUEST_TOUR:
                    void this.startGuestTour()
                    break
                case TourChoice.CANCEL:
                default:
                    break
            }
        })
    }

    private async startFullTour() {
        this.fullTourStartedAt = Date.now()
        const mainTourSteps = this.tourStepsService.getFullTourSteps()
        await this.startTour(mainTourSteps)
    }

    private async startGuestTour() {
        const guestTourSteps = this.tourStepsService.getGuestTourSteps()
        await this.startTour(guestTourSteps)
    }

    private async startTour(steps: ExtendedDriveStep[]) {
        await this.ensureDriverReady()
        if (!this.driverObj) {
            console.error('Tour driver failed to initialise')
            return
        }

        this.currentSteps = steps
        this.driverObj.setSteps(steps)
        this.tourStepsService.setNextStepCallback(() => {
            this.tourStepsService.cleanupEventHandlers()
            this.driverObj?.moveNext()
        })
        await this.driveFromStart()
    }

    private async driveFromStart() {
        this.tourStepsService.cleanupEventHandlers()
        this.storageService.saveActiveTab('discover')
        this.dashboardService.clearDashboardState()
        await this.router.navigate(['/dashboard'])

        const deadline = Date.now() + 5000
        while (!document.querySelector('.catalog-panel--inline .plugin-card') && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 100))
        }

        this.driverObj?.drive(0)
    }

    // Remove bookmarked computation that was created during the tour for the Ventotene
    private async removeTourBookmarks(tourStartedAt: number) {
        const tourRuns = this.storageService
            .getPluginRuns()
            .filter(
                run =>
                    parseUtcTimestamp(run.request_ts).getTime() >= tourStartedAt && run.aoiName?.includes('Ventotene')
            )
        for (const run of tourRuns) {
            await this.storageService.deleteComputation(run.correlation_uuid)
        }
    }

    private async ensureDriverReady(): Promise<void> {
        if (!this.driverInitPromise) {
            this.driverInitPromise = this.loadDriver()
        }

        await this.driverInitPromise
    }

    private async loadDriver(lang = this.translocoService.getActiveLang()): Promise<void> {
        try {
            const translations = await firstValueFrom(
                this.translocoService
                    .selectTranslateObject<{
                        prevButton: string
                        closeButton: string
                        exitConfirmation: string
                    }>('walkthrough.tourEngine', {}, lang)
                    .pipe(take(1))
            )
            await this.configureDriver(translations)
        } catch (error) {
            console.warn(`Failed to load tour translations for lang ${lang}`, error)
            await this.configureDriver({
                prevButton: this.translocoService.translate('walkthrough.tourEngine.prevButton', {}, lang),
                closeButton: this.translocoService.translate('walkthrough.tourEngine.closeButton', {}, lang),
                exitConfirmation: this.translocoService.translate('walkthrough.tourEngine.exitConfirmation', {}, lang)
            })
        }
    }

    private async configureDriver(translations: { prevButton: string; closeButton: string; exitConfirmation: string }) {
        const { driver } = await import('driver.js')
        const exitConfirmation = translations.exitConfirmation

        this.driverObj = driver({
            showProgress: true,
            animate: true,
            showButtons: ['next', 'previous', 'close'],
            prevBtnText: translations.prevButton,
            doneBtnText: translations.closeButton,
            steps: [],
            overlayOpacity: 0.4,
            onDestroyStarted: () => {
                const instance = this.driverObj
                if (!instance) {
                    return
                }

                if (!instance.hasNextStep() || confirm(exitConfirmation)) {
                    instance.destroy()
                }
            },
            onDestroyed: () => {
                this.tourStepsService.cleanupEventHandlers()

                const tourStartedAt = this.fullTourStartedAt
                this.fullTourStartedAt = null
                if (tourStartedAt) {
                    void this.removeTourBookmarks(tourStartedAt)
                }
            },
            onPrevClick: () => {
                this.tourStepsService.showPopoverLoadingState()
                void this.driveFromStart()
            },
            onNextClick: () => {
                const instance = this.driverObj
                if (!instance) {
                    return
                }

                if (!instance.hasNextStep()) {
                    instance.destroy()
                } else {
                    this.tourStepsService.showPopoverLoadingState()
                    const currentStepIndex = instance.getActiveIndex()
                    if (currentStepIndex !== undefined && currentStepIndex < this.currentSteps.length) {
                        this.currentSteps[currentStepIndex]?.onNextClicked?.()
                    }
                }
            }
        })

        if (this.currentSteps.length) {
            this.driverObj.setSteps(this.currentSteps)
        }
    }
}
