import { Injectable } from '@angular/core'
import { MapGeoJsonUtils } from '@app/dashboard/map/utils/map-geojson.utils'
import type { Feature as GeoJSONFeature, MultiPolygon, Polygon } from 'geojson'
import type { GeoJSONSource, Map as MaplibreMap } from 'maplibre-gl'
import { difference, type Geom as PolyclipGeom } from 'polyclip-ts'

const WORLD: PolyclipGeom = [
    [
        [-180, -90],
        [180, -90],
        [180, 90],
        [-180, 90],
        [-180, -90]
    ]
]

export type FoWGeometryType = 'focused' | 'pinned' | 'constraint'

const PAINT = { fog: 'rgba(51, 51, 51, 0.35)', outline: '#666' }
const IMAGERY_PAINT = { fog: 'rgba(255, 255, 255, 0.4)', outline: '#fff' }

interface FoWGeometry {
    geometry: GeoJSONFeature
    type: FoWGeometryType
}

@Injectable({
    providedIn: 'root'
})
export class MapFoWManagerService {
    private readonly SOURCE_ID = 'fow-source'
    private readonly LAYER_ID = 'fow-layer'
    private readonly OUTLINE_SOURCE_ID = 'fow-outline-source'
    private readonly OUTLINE_LAYER_ID = 'fow-outline-layer'

    private geometriesByMap = new WeakMap<MaplibreMap, Map<string, FoWGeometry>>()
    private primaryMap?: MaplibreMap

    setMap(map: MaplibreMap, isPrimary: boolean = false): void {
        if (isPrimary) {
            this.primaryMap = map
        }
        if (!this.geometriesByMap.has(map)) {
            this.geometriesByMap.set(map, new Map())
        }
        map.on('style.load', () => this.updateMapLayers(map))

        if (map.isStyleLoaded()) {
            this.updateMapLayers(map)
        }
    }

    restorePrimaryMap(): void {
        if (this.primaryMap) {
            this.updateMapLayers(this.primaryMap)
        }
    }

    addGeometry(map: MaplibreMap, id: string, geometry: GeoJSONFeature, type: FoWGeometryType): void {
        this.getGeometries(map).set(id, { geometry, type })
        this.updateMapLayers(map)
    }

    clearByType(map: MaplibreMap, type: FoWGeometryType): void {
        if (this.deleteByType(map, type)) this.updateMapLayers(map)
    }

    // Replace all geometries of one type in a single mask recomputation
    setGeometriesByType(map: MaplibreMap, type: FoWGeometryType, features: GeoJSONFeature[]): void {
        const changed = this.deleteByType(map, type)
        const geometries = this.getGeometries(map)
        features.forEach((feature, index) => geometries.set(`${type}-${index}`, { geometry: feature, type }))
        if (changed || features.length > 0) this.updateMapLayers(map)
    }

    private deleteByType(map: MaplibreMap, type: FoWGeometryType): boolean {
        const geometries = this.getGeometries(map)
        let changed = false
        for (const [id, geom] of geometries) {
            if (geom.type === type) {
                geometries.delete(id)
                changed = true
            }
        }
        return changed
    }

    private getGeometries(map: MaplibreMap): Map<string, FoWGeometry> {
        let geometries = this.geometriesByMap.get(map)
        if (!geometries) {
            geometries = new Map<string, FoWGeometry>()
            this.geometriesByMap.set(map, geometries)
        }
        return geometries
    }

    private updateMapLayers(map: MaplibreMap): void {
        const geometries = this.getGeometries(map)

        if (geometries.size === 0) {
            if (map.getLayer(this.LAYER_ID)) map.removeLayer(this.LAYER_ID)
            if (map.getSource(this.SOURCE_ID)) map.removeSource(this.SOURCE_ID)
            if (map.getLayer(this.OUTLINE_LAYER_ID)) map.removeLayer(this.OUTLINE_LAYER_ID)
            if (map.getSource(this.OUTLINE_SOURCE_ID)) map.removeSource(this.OUTLINE_SOURCE_ID)
            return
        }

        const polygons: GeoJSONFeature<Polygon | MultiPolygon>[] = []

        for (const { geometry: feat } of geometries.values()) {
            if (MapGeoJsonUtils.isPolygonal(feat?.geometry)) {
                polygons.push(feat as GeoJSONFeature<Polygon | MultiPolygon>)
            }
        }

        if (polygons.length === 0) return

        // The fog is everything outside the polygons, including any holes in or gaps enclosed by them.
        const fowFeature: GeoJSONFeature<MultiPolygon> = {
            type: 'Feature',
            geometry: {
                type: 'MultiPolygon',
                coordinates: difference(WORLD, ...polygons.map(p => p.geometry.coordinates as PolyclipGeom))
            },
            properties: {}
        }

        const source = map.getSource(this.SOURCE_ID) as GeoJSONSource | undefined
        if (source) {
            source.setData(fowFeature)
        } else {
            map.addSource(this.SOURCE_ID, { type: 'geojson', data: fowFeature })
        }

        if (!map.getLayer(this.LAYER_ID)) {
            map.addLayer({ id: this.LAYER_ID, type: 'fill', source: this.SOURCE_ID })
        }

        // Add outline layer for artifact boundaries
        const outlineData: GeoJSONFeature<MultiPolygon> = {
            type: 'Feature',
            geometry: {
                type: 'MultiPolygon',
                coordinates: polygons.flatMap(p => MapGeoJsonUtils.toMultiPolygon(p.geometry).coordinates)
            },
            properties: {}
        }

        const outlineSource = map.getSource(this.OUTLINE_SOURCE_ID) as GeoJSONSource | undefined
        if (outlineSource) {
            outlineSource.setData(outlineData)
        } else {
            map.addSource(this.OUTLINE_SOURCE_ID, { type: 'geojson', data: outlineData })
        }

        if (!map.getLayer(this.OUTLINE_LAYER_ID)) {
            map.addLayer({
                id: this.OUTLINE_LAYER_ID,
                type: 'line',
                source: this.OUTLINE_SOURCE_ID,
                paint: {
                    'line-width': 2,
                    'line-opacity': 0.75,
                    'line-dasharray': [4, 1]
                }
            })
        }

        const paint = this.isImageryBasemap(map) ? IMAGERY_PAINT : PAINT
        map.setPaintProperty(this.LAYER_ID, 'fill-color', paint.fog)
        map.setPaintProperty(this.OUTLINE_LAYER_ID, 'line-color', paint.outline)

        map.moveLayer(this.LAYER_ID)
        map.moveLayer(this.OUTLINE_LAYER_ID)
    }

    // Only the satellite basemap has a raster layer as its bottom-most layer
    private isImageryBasemap(map: MaplibreMap): boolean {
        const bottomLayerId = map.getLayersOrder().at(0)
        return bottomLayerId !== undefined && map.getLayer(bottomLayerId)?.type === 'raster'
    }
}
