import { animate, state, style, transition, trigger } from '@angular/animations'
import { CommonModule } from '@angular/common'
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    OnDestroy,
    TemplateRef,
    ViewChild,
    inject
} from '@angular/core'
import { MatDialog } from '@angular/material/dialog'
import { MatTabsModule } from '@angular/material/tabs'
import { ActivatedRoute, Router, RouterOutlet } from '@angular/router'
import { AppwriteService } from '@app/auth/appwrite.service'
import { formatSourceText, processSourceUrls, sortSourcesByAuthor } from '@app/utils/source.utils'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'
import {
    LucideChevronsDown,
    LucideChevronsUp,
    LucideCircleArrowLeft,
    LucideCircleX,
    LucideCloudOff,
    LucideDiamondPlus,
    LucideExternalLink,
    LucideX
} from '@lucide/angular'
import { TippyDirective } from '@ngneat/helipopper'
import { Models } from 'appwrite'
import { MARKED_EXTENSIONS, MarkdownModule, MarkedRenderer, provideMarkdown } from 'ngx-markdown'
import { NgScrollbarModule } from 'ngx-scrollbar'
import { ToastrService } from 'ngx-toastr'
import { EMPTY, Observable, Subscription, catchError, combineLatest, map, switchMap, tap } from 'rxjs'
import { ComputationsIndexComponent } from '../computations-index/computations-index.component'
import { MapArtifactManagerService } from '../map/map-artifact-manager.service'
import { PluginCatalogComponent } from '../plugin-catalog/plugin-catalog.component'
import { ReportService } from '../report/report.service'
import { PluginParameterComponent } from './plugin-parameter/plugin-parameter.component'
import { ComputeState, Plugin } from './plugin.interface'
import { PluginService } from './plugin.service'

@Component({
    selector: 'app-plugin',
    templateUrl: './plugin.component.html',
    styleUrls: ['./plugin.component.scss'],
    providers: [
        provideMarkdown({
            markedExtensions: [
                {
                    provide: MARKED_EXTENSIONS,
                    multi: true,
                    useValue: {
                        renderer: {
                            // Open external links in a new tab
                            link(token) {
                                const html = MarkedRenderer.prototype.link.call(this, token)
                                return /^https?:\/\//i.test(token.href)
                                    ? html.replace('<a ', '<a target="_blank" rel="noopener noreferrer" ')
                                    : html
                            }
                        }
                    }
                }
            ]
        })
    ],
    imports: [
        CommonModule,
        MarkdownModule,
        MatTabsModule,
        ComputationsIndexComponent,
        PluginCatalogComponent,
        PluginParameterComponent,
        TippyDirective,
        NgScrollbarModule,
        LucideChevronsDown,
        LucideChevronsUp,
        LucideCircleArrowLeft,
        LucideCircleX,
        LucideCloudOff,
        LucideDiamondPlus,
        LucideExternalLink,
        LucideX,
        TranslocoModule,
        RouterOutlet
    ],
    changeDetection: ChangeDetectionStrategy.Eager,
    animations: [
        trigger('accordion', [
            state(
                'collapsed',
                style({
                    height: '0',
                    overflow: 'hidden',
                    opacity: '0',
                    padding: '0'
                })
            ),
            state(
                'expanded',
                style({
                    height: '*',
                    overflow: 'visible',
                    opacity: '1'
                })
            ),
            transition('collapsed <=> expanded', animate('300ms ease-in-out'))
        ])
    ]
})
export class PluginComponent implements AfterViewInit, OnDestroy {
    private pluginService = inject(PluginService)
    private route = inject(ActivatedRoute)
    private router = inject(Router)
    private cdr = inject(ChangeDetectorRef)
    private appwriteService = inject(AppwriteService)
    private dialog = inject(MatDialog)
    private reportService = inject(ReportService)
    private translocoService = inject(TranslocoService)
    private mapArtifactManager = inject(MapArtifactManagerService)
    private toastr = inject(ToastrService)

    @ViewChild('pluginMethodologyDialog') pluginMethodologyDialog!: TemplateRef<Plugin>
    @ViewChild('pluginCreditsDialog') pluginCreditsDialog!: TemplateRef<Plugin>

    pluginObs$: Observable<Plugin> | undefined
    computeState: ComputeState = 'inactive'
    loading = true
    detailActive = false
    returningFromDetail = false
    isPurposeExpanded = false
    shortPurpose = ''
    isReportVisible = false

    private reportVisibilitySubscription: Subscription | undefined
    private loadedPluginId?: string

    user: Models.User<Models.Preferences> | null = null

    ngAfterViewInit(): void {
        this.loadPluginDetails()

        this.pluginService.getComputeState().subscribe(computeState => {
            this.computeState = computeState
            this.cdr.detectChanges()
            this.isPurposeExpanded = false
        })

        this.appwriteService._user.subscribe(user => {
            this.user = user
        })

        this.reportVisibilitySubscription = this.reportService.isVisible$.subscribe(isVisible => {
            this.isReportVisible = isVisible
        })
    }

    ngOnDestroy(): void {
        if (this.reportVisibilitySubscription) {
            this.reportVisibilitySubscription.unsubscribe()
        }
        this.pluginService.setActivePlugin(null)
    }

    private loadPluginDetails() {
        this.pluginObs$ = combineLatest([this.route.paramMap, this.translocoService.langChanges$]).pipe(
            map(([params]) => params.get('name')),
            switchMap(pluginId => {
                if (!pluginId || pluginId == '') {
                    throw Error(`Plugin ${pluginId} does not exist`)
                }

                this.loading = true

                return this.pluginService.getPluginDetails(pluginId).pipe(
                    tap(plugin => processSourceUrls(plugin.sources)),
                    tap(plugin => {
                        plugin.assets.icon = this.pluginService.getIconUrl(plugin.id)
                        this.shortPurpose = this.extractFirstSentence(plugin.purpose)
                        this.loading = false
                        this.loadedPluginId = plugin.id
                        this.pluginService.setActivePlugin(plugin)
                        return plugin
                    }),
                    catchError(error => {
                        this.loading = false
                        if (error.status === 404) {
                            this.router.navigate(['/404'], { skipLocationChange: true })
                            return EMPTY
                        }
                        this.toastr.error(
                            this.translocoService.translate('plugin.loadFailed', {
                                plugin: this.pluginService.getPluginNameById(pluginId)
                            })
                        )
                        this.router.navigate(
                            this.loadedPluginId ? ['/dashboard/plugin', this.loadedPluginId] : ['/dashboard'],
                            { replaceUrl: true }
                        )
                        return EMPTY
                    })
                )
            })
        )
    }

    enterComputeState() {
        if (this.isReportVisible) {
            const confirmMessage = this.translocoService.translate('plugin.reportExitConfirm.message')
            if (confirm(confirmMessage)) {
                this.reportService.closeReport()
            } else {
                return
            }
        }

        this.pluginService.setComputeState('compute-ready')
        this.mapArtifactManager.clearAll()
        if (this.detailActive) {
            this.leaveDetail()
        }
    }

    onDetailActivate() {
        this.detailActive = true
        this.returningFromDetail = false
    }

    // Only slide the list back in when it is what replaces the detail view,
    // not when leaving the detail for the compute panel
    onDetailDeactivate() {
        this.detailActive = false
        this.returningFromDetail = this.computeState === 'inactive'
    }

    leaveDetail() {
        this.router.navigate(['/dashboard/plugin', this.route.snapshot.paramMap.get('name')])
    }

    exitComputeState() {
        this.pluginService.setComputeState('inactive')
    }

    extractFirstSentence(text: string): string {
        const firstSentenceMatch = text.match(/(.*?)[.!?](\s|$)/)
        return firstSentenceMatch ? firstSentenceMatch[0] : text
    }

    togglePurposeExpand(): void {
        this.isPurposeExpanded = !this.isPurposeExpanded
    }

    formatSourceText = formatSourceText
    sortSourcesByAuthor = sortSourcesByAuthor

    openDialog(plugin: Plugin): void {
        this.dialog.open(this.pluginMethodologyDialog, {
            data: plugin,
            autoFocus: false
        })
    }

    openCreditsDialog(plugin: Plugin): void {
        this.dialog.open(this.pluginCreditsDialog, {
            data: plugin,
            autoFocus: false
        })
    }

    closeDialog(): void {
        this.dialog.closeAll()
    }
}
