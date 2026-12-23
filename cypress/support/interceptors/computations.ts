import { cypressEnvironment } from '../cypress-environment'
import { jinrongjieAoi, triangleGeometry } from './aois'

const STORAGE_BASE = 'http://storage.example.com/store'

const mockStoreArtifact = (
    correlationUuid: string,
    filename: string,
    response: { fixture: string } | { body: unknown },
    alias: string
) => {
    const storageUrl = `${STORAGE_BASE}/${correlationUuid}/${filename}`
    cy.intercept(`${cypressEnvironment.apiBasePath}/store/${correlationUuid}/${filename}`, {
        body: { go_to: storageUrl }
    }).as(`${alias}GoTo`)
    cy.intercept(storageUrl, response).as(alias)
}

interface ComputationFields {
    aoi: object
    artifacts: object[]
    [field: string]: unknown
}

// Mocks the metadata of a successful blueprint run. `fields` adds to the defaults or replaces them.
const mockComputation = (alias: string, uuid: string, { artifacts, ...fields }: ComputationFields) => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/store/${uuid}/metadata`, {
        body: {
            correlation_uuid: uuid,
            request_ts: new Date('2023-09-27T16:42:52+01:00'),
            params: { bool_blueprint: true },
            plugin_info: { id: 'plugin_blueprint', version: '1.0.0' },
            status: 'SUCCESS',
            message: '-',
            ...fields,
            artifacts: artifacts.map(artifact => ({ correlation_uuid: uuid, ...artifact }))
        }
    }).as(alias)
}

const connectivityArtifact = {
    name: 'Connectivity',
    modality: 'VECTOR_MAP_LAYER',
    primary: true,
    tags: [],
    summary: 'How accessible are the locations surrounding each path?',
    description: 'The share of surrounding paths that can be reached within the maximum trip duration.',
    sources: [],
    rank: 0,
    attachments: {
        legend: {
            legend_data: {
                cmap_name: 'seismic',
                ticks: {
                    'Low Connectivity': 1.0,
                    'Medium Connectivity': 0.5,
                    'High Connectivity': 0.0
                }
            },
            legend_type: 'CONTINUOUS'
        }
    }
}

const HIWALK_UUID = '8d81bea0-7183-4083-aae0-b751f9813de5'

export const mockPostPluginRun = () => {
    cy.intercept('POST', `${cypressEnvironment.apiBasePath}/plugin/hiwalk?lang=en`, {
        body: {
            correlation_uuid: HIWALK_UUID
        },
        delay: 100
    }).as('postPluginRun')
}

export const mockComputationRunState = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/computation/${HIWALK_UUID}/state`, {
        body: {
            state: 'SUCCESS',
            message: ''
        }
    }).as('getComputationRunState')
}

export const mockPluginHiWalkComputation = () =>
    mockComputation('getPluginHiWalkComputation', HIWALK_UUID, {
        request_ts: '2025-06-10T12:26:34.929303',
        deduplication_key: 'df845f2d-f836-4288-7ee2-91d9dad16cca',
        cache_epoch: 120,
        valid_until: '2025-08-28T00:00:00',
        params: {
            naturalness_index: 'NDVI',
            indicators_to_compute: []
        },
        requested_params: {
            naturalness_index: 'NDVI',
            indicators_to_compute: []
        },
        aoi: {
            type: 'Feature',
            geometry: triangleGeometry,
            properties: {
                name: 'Ventotene',
                id: '-40782'
            }
        },
        artifacts: [
            {
                name: 'Path Category',
                modality: 'VECTOR_MAP_LAYER',
                primary: true,
                tags: [],
                summary: 'Who shares this path with me?',
                description: 'Paths exclusively for pedestrians are safer and more comfortable than shared ones.',
                filename: '40368c53-5c5d-4070-b6c8-a6ec2b630d27_walkable.geojson',
                sources: [],
                rank: 0,
                attachments: {
                    legend: {
                        legend_data: {
                            Designated: '#3b4cc0',
                            'Shared with bikes': '#7b9ff9',
                            'Shared with cars up to 15 km/h': '#dcdddd',
                            'Shared with cars up to 30 km/h': '#f2cbb7',
                            'Shared with cars up to 50 km/h': '#f7ac8e',
                            'Shared with cars above 50 km/h': '#ee8468',
                            'Shared with cars of unknown speed': '#d65244',
                            'No access': '#b40426',
                            Unknown: '#808080'
                        },
                        legend_type: 'DISCRETE'
                    }
                }
            },
            {
                name: 'Distribution of Path Categories',
                modality: 'CHART_PLOTLY',
                primary: true,
                tags: [],
                summary: 'How is the total length of paths distributed across the path categories?',
                description: null,
                filename: '761e46a7-3cdb-4068-b477-7e331c5eccfe_aggregation_aoi_category_stacked_bar.json',
                sources: [],
                rank: 1,
                attachments: {}
            }
        ],
        plugin_info: {
            id: 'hiwalk',
            version: '2.0.1'
        },
        message: null,
        artifact_errors: {}
    })

export const mockHiWalkSearch = () => {
    cy.intercept(`**/${cypressEnvironment.apiBasePath}/computation/search?*plugin_id=hiwalk*`, {
        body: {
            items: [
                {
                    correlation_uuid: HIWALK_UUID,
                    request_ts: '2025-06-10T12:26:34.929303',
                    plugin_id: 'hiwalk',
                    aoi_name: 'Ventotene',
                    language: 'en'
                }
            ],
            current_page: null,
            current_page_backwards: null,
            previous_page: null,
            next_page: null
        }
    }).as('getHiWalkSearch')
}

const BLUEPRINT_UUID = '8649e714-f29d-423f-85ce-cd55f4e5022a'
const BLUEPRINT_TABLE = '2b983131-5bf9-4cdb-9c36-f6e910817407_table.csv'

export const mockPluginBlueprintComputation = () =>
    mockComputation('getPluginBlueprintComputation', BLUEPRINT_UUID, {
        request_ts: '2024-12-17T08:55:23.807074Z',
        params: {
            bool_showcase: true
        },
        aoi: {
            type: 'Feature',
            geometry: triangleGeometry,
            properties: {
                name: 'Heidelberg',
                id: '-285864'
            },
            id: 'admin_world_water.-285864'
        },
        artifacts: [
            {
                name: 'A Text',
                modality: 'MARKDOWN',
                primary: true,
                tags: ['input'],
                summary: 'A JSON-block of the input parameters',
                description: null,
                filename: '73fb8180-efb4-43b7-8d69-f223d5473dc7_markdown.md',
                sources: [],
                rank: 0,
                attachments: {}
            },
            {
                name: 'Character Count',
                modality: 'TABLE',
                primary: true,
                tags: ['input'],
                summary: 'The table lists the number of occurrences for each character in the input parameters.',
                description: 'A table with two columns.',
                filename: BLUEPRINT_TABLE,
                sources: [],
                rank: 1,
                attachments: {}
            }
        ],
        plugin_info: {
            id: 'plugin_blueprint',
            version: '0.3.0'
        }
    })

export const mockBlueprintTable = () =>
    mockStoreArtifact(BLUEPRINT_UUID, BLUEPRINT_TABLE, { fixture: 'sample_table_blueprint.csv' }, 'getBlueprintTable')

const GEOTIFF_UUID = '8a897536-c4b4-4e5a-9d70-50430183ac66'
const GEOTIFF_RASTER = 'a126bc7d-1236-4459-97d8-65afc529053e_raster_blueprint.tiff'

export const mockGeoTiffComputation = () =>
    mockComputation('getGeoTiffComputation', GEOTIFF_UUID, {
        aoi: jinrongjieAoi('金融街街道'),
        artifacts: [
            {
                name: 'LULC Classification',
                modality: 'RASTER_MAP_LAYER',
                primary: true,
                tags: [],
                summary: 'A land-use and land-cover classification of a user defined area.',
                description: 'The classification is created using a deep learning model.',
                filename: GEOTIFF_RASTER,
                sources: [],
                rank: 0,
                attachments: {
                    legend: {
                        legend_data: {
                            unknown: '#000',
                            'built-up': '#f00',
                            forest: '#4dc800',
                            water: '#82c8fa',
                            farmland: '#ffff50',
                            permanent_crops: '#e68000',
                            grass: '#cdebb0'
                        },
                        legend_type: 'DISCRETE'
                    }
                }
            }
        ]
    })

export const mockGeoTiff = () =>
    mockStoreArtifact(GEOTIFF_UUID, GEOTIFF_RASTER, { fixture: 'sample_raster_blueprint.tiff' }, 'getGeoTiff')

const JINRONGJIE_UUID = '3495b256-6ebc-4cd1-a2f5-8216f57f7f85'
const JINRONGJIE_CONNECTIVITY = '2075e569-8576-4842-ba7a-13f703275da3_raster_blueprint.geojson'
const JINRONGJIE_DETOUR_FACTOR = 'sample_vector_detourfactors-jinrongjie.geojson'

export const mockGeoJsonComputationJinrongjie = () =>
    mockComputation('getGeoJsonComputationJinrongjie', JINRONGJIE_UUID, {
        aoi: jinrongjieAoi('Jinrongjie'),
        artifacts: [
            { ...connectivityArtifact, filename: JINRONGJIE_CONNECTIVITY },
            {
                name: 'Detour Factor',
                primary: true,
                tags: [],
                filename: JINRONGJIE_DETOUR_FACTOR,
                summary: 'Can I reach my surroundings without big detours?',
                description: 'Detour factors measure how directly you can walk to surrounding locations.',
                sources: [],
                modality: 'VECTOR_MAP_LAYER',
                attachments: {
                    legend: {
                        title: null,
                        legend_data: {
                            Unreachable: '#990404',
                            'High Detour': '#e75a13',
                            'Medium Detour': '#eea321'
                        },
                        legend_type: 'DISCRETE'
                    }
                },
                rank: 6
            }
        ]
    })

export const mockGeoJsonJinrongjie = () =>
    mockStoreArtifact(
        JINRONGJIE_UUID,
        JINRONGJIE_CONNECTIVITY,
        { fixture: 'sample_vector_blueprint-jinrongjie.geojson' },
        'getGeoJsonJinrongjie'
    )

export const mockGeoJsonDetourFactorsJinrongjie = () =>
    mockStoreArtifact(
        JINRONGJIE_UUID,
        JINRONGJIE_DETOUR_FACTOR,
        { fixture: 'sample_vector_detourfactors-jinrongjie.geojson' },
        'getGeoJsonDetourFactorsJinrongjie'
    )

const SIMPLE_UUID = '1cfd2634-1724-43a2-ab1e-6466ba433364'
const SIMPLE_CONNECTIVITY = '4d715d0f-a3ec-4d9c-8aed-d01a4e07165a_block_blueprint.geojson'

export const mockSimpleGeoJsonComputation = () =>
    mockComputation('getSimpleGeoJsonComputation', SIMPLE_UUID, {
        aoi: jinrongjieAoi('Jinrongjie'),
        artifacts: [{ ...connectivityArtifact, filename: SIMPLE_CONNECTIVITY }]
    })

export const mockSimpleGeoJson = () =>
    mockStoreArtifact(
        SIMPLE_UUID,
        SIMPLE_CONNECTIVITY,
        { fixture: 'simple_vector_blueprint.geojson' },
        'getSimpleGeoJson'
    )

const POINTS_DISPLAY = 'points-display.geojson'

// Both computations below carry this artifact, each with its own file behind it
const pointsArtifact = {
    name: 'Points',
    modality: 'VECTOR_MAP_LAYER',
    primary: true,
    tags: ['primary school', 'school'],
    summary: 'Schools in the area of interest including a dummy school in the center.',
    description: 'The schools are taken from OSM at the date given in the input form.',
    filename: 'points.gpkg',
    sources: [],
    rank: 5,
    attachments: {
        legend: {
            title: null,
            legend_data: {
                Dummy: '#b30326'
            },
            legend_type: 'DISCRETE'
        },
        display_filename: POINTS_DISPLAY
    }
}

export const HD_DONUT_UUID = '5f9a4302-557f-4046-8f86-9d5d1c0509d3'

// The aoi is a ring: a polygon with a hole
export const mockHdDonutComputation = () =>
    cy.fixture('hd-donut_aoi.json').then(aoi =>
        mockComputation('getHdDonutComputation', HD_DONUT_UUID, {
            request_ts: '2026-12-16T10:38:10.838078Z',
            aoi,
            artifacts: [pointsArtifact]
        })
    )

export const mockHdDonutPoints = () =>
    mockStoreArtifact(HD_DONUT_UUID, POINTS_DISPLAY, { fixture: 'hd-donut_points.geojson' }, 'getHdDonutPoints')

export const NEUENHEIM_SQUARE_UUID = '54b228f5-c78b-4b63-8193-b8a0a9f23c83'

// The aoi lies inside the hole of the HD Donut one
export const mockNeuenheimSquareComputation = () =>
    cy.fixture('neuenheim-square_aoi.json').then(aoi =>
        mockComputation('getNeuenheimSquareComputation', NEUENHEIM_SQUARE_UUID, {
            request_ts: '2026-12-16T10:39:42.016729Z',
            aoi,
            artifacts: [pointsArtifact]
        })
    )

export const mockNeuenheimSquarePoints = () =>
    mockStoreArtifact(
        NEUENHEIM_SQUARE_UUID,
        POINTS_DISPLAY,
        { fixture: 'neuenheim-square_points.geojson' },
        'getNeuenheimSquarePoints'
    )
