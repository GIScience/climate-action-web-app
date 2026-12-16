import { HttpClient, HttpParams } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { environment } from '@environments/environment'
import { TranslocoService } from '@jsverse/transloco'
import type { Feature as GeoJSONFeature, MultiPolygon } from 'geojson'
import { BehaviorSubject, map, Observable, of, throwError } from 'rxjs'
import { catchError, concatMap, delay, retryWhen, shareReplay, tap, timeout } from 'rxjs/operators'
import { StorageService } from '../../storage.service'
import { ComputationRunState, ComputationRunStateInfo } from '../common/status.types'
import {
    ComputationDatabaseEntity,
    ComputationID,
    ComputationMetadata,
    SearchCentroidCollection,
    SearchPage
} from '../computations-index/computation.interface'
import { ComputeState, Plugin } from './plugin.interface'

@Injectable({
    providedIn: 'root'
})
export class PluginService {
    private http = inject(HttpClient)
    private storageService = inject(StorageService)
    private translocoService = inject(TranslocoService)

    private apiUrl = environment.climateActionApiUrl

    private computeStateSubject = new BehaviorSubject<ComputeState>('inactive')
    private activePluginSubject = new BehaviorSubject<Plugin | null>(null)

    public computeState$ = this.computeStateSubject.asObservable()
    public activePlugin$ = this.activePluginSubject.asObservable()

    private pluginsCache = new Map<string, Observable<Plugin[]>>()
    private pluginNameCache = new Map<string, string>()
    private metadataCache = new Map<string, { data: ComputationMetadata; timestamp: number }>()
    private readonly METADATA_CACHE_TTL = 60 * 60 * 1000

    getIconUrl(pluginId: string) {
        return `${this.apiUrl}/store/${pluginId}/icon`
    }

    getPlugins(): Observable<Plugin[]> {
        const lang = this.translocoService.getActiveLang()
        let plugins$ = this.pluginsCache.get(lang)
        if (!plugins$) {
            plugins$ = this.http.get<Plugin[]>(`${this.apiUrl}/plugin`, { params: { lang } }).pipe(
                tap(plugins => {
                    plugins.forEach(p => this.pluginNameCache.set(p.id, p.name))
                }),
                shareReplay(1)
            )
            this.pluginsCache.set(lang, plugins$)
        }
        return plugins$
    }

    getPluginNameById(pluginId: string): string {
        return this.pluginNameCache.get(pluginId) || pluginId
    }

    getPluginDetails(pluginName: string): Observable<Plugin> {
        return this.http
            .get<Plugin>(`${this.apiUrl}/plugin/${pluginName}`, {
                params: { lang: this.translocoService.getActiveLang() }
            })
            .pipe(tap(plugin => this.pluginNameCache.set(plugin.id, plugin.name)))
    }

    computePlugin(pluginId: string, params: object): Observable<ComputationID> {
        return this.http.post<ComputationID>(`${this.apiUrl}/plugin/${pluginId}`, params, {
            params: { lang: this.translocoService.getActiveLang() }
        })
    }

    getSearch(pluginId?: string, cursor: string | null = null, pageSize: number = 10): Observable<SearchPage> {
        let params = new HttpParams().set('page_size', String(pageSize))
        if (pluginId) {
            params = params.set('plugin_id', pluginId)
        }
        if (cursor) {
            params = params.set('cursor', cursor)
        }
        return this.http.get<SearchPage>(`${this.apiUrl}/computation/search`, { params })
    }

    getSearchCentroids(pluginId: string): Observable<SearchCentroidCollection> {
        const params = new HttpParams().set('plugin_id', pluginId)
        return this.http.get<SearchCentroidCollection>(`${this.apiUrl}/computation/search/centroids`, { params })
    }

    getComputationRunState(id: string): Observable<ComputationRunStateInfo> {
        return this.http.get<ComputationRunStateInfo>(`${this.apiUrl}/computation/${id}/state`)
    }

    getComputationMetadata(id: string): Observable<ComputationMetadata> {
        const cached = this.metadataCache.get(id)
        if (cached && Date.now() - cached.timestamp < this.METADATA_CACHE_TTL) {
            return of(cached.data)
        }

        const requestTimeout = 5000
        const maxRetries = 3
        return this.http.get<ComputationMetadata>(`${this.apiUrl}/store/${id}/metadata`).pipe(
            timeout(requestTimeout),
            retryWhen(errors =>
                errors.pipe(
                    concatMap((error, index) => {
                        if (error?.status !== 404 && index < maxRetries) {
                            console.warn(`Retrying request for computation ${id} (${index + 1})...`)
                            return of(error).pipe(delay((index + 1) * 1000))
                        }
                        return throwError(() => error)
                    })
                )
            ),
            catchError(error => {
                console.error(`Error fetching computation ${id}:`, error)
                return throwError(() => error)
            }),
            map((metadata: ComputationMetadata) => {
                metadata.aoi = metadata.aoi as unknown as GeoJSONFeature<MultiPolygon>
                return metadata
            }),
            tap(metadata => {
                this.metadataCache.set(id, { data: metadata, timestamp: Date.now() })
            })
        )
    }

    setActivePlugin(plugin: Plugin | null): void {
        this.activePluginSubject.next(plugin)
    }

    setComputeState(computeState: ComputeState): void {
        this.computeStateSubject.next(computeState)
    }

    getComputeState(): Observable<ComputeState> {
        return this.computeState$
    }

    storeNewComputes(compute: ComputationDatabaseEntity): Promise<void> {
        return this.storageService.storeNewCompute(compute)
    }

    getPluginRuns() {
        return this.storageService.getPluginRunsObservable()
    }

    async updateRunStatus(correlationId: string, newStatus: ComputationRunState) {
        await this.storageService.updateComputation(correlationId, { status: newStatus })
    }

    // Fetches the computation's valid_until in the background and saves it on the stored run.
    // If the fetch fails, the run keeps no value, which counts as expired.
    storeValidUntil(correlationId: string): void {
        this.getComputationMetadata(correlationId).subscribe({
            next: ({ valid_until }) => void this.storageService.updateComputation(correlationId, { valid_until }),
            error: () => undefined
        })
    }
}
