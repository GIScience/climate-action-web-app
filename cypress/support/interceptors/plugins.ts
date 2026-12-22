import { cypressEnvironment } from '../cypress-environment'

const authors = [
    {
        name: 'Max Mustermann',
        affiliation: 'XYZ gGmbH',
        website: 'https://example.com/'
    },
    {
        name: 'Erika Mustermann',
        affiliation: 'Consultant at XYZ gGmbH',
        website: 'https://example.com/'
    }
]

const blueprintWithoutSchema = {
    name: 'Plugin Blueprint',
    authors,
    version: '0.0.1',
    concerns: [],
    purpose: '',
    methodology: '',
    sources: [
        {
            pages: '14-15',
            volume: '2',
            journal: 'J. Geophys. Res.',
            year: '1954',
            title: 'Nothing Particular',
            author: 'J. G. Smith and H. K. Weston',
            ENTRYTYPE: 'article',
            ID: 'smit54'
        }
    ],
    assets: {
        icon: 'assets/plugin_blueprint/0.0.1/ICON.jpeg'
    },
    id: 'plugin_blueprint',
    library_version: '5.1.0',
    online: true
}

const blueprintPlugin = {
    ...blueprintWithoutSchema,
    operator_schema: {
        $defs: {
            Mapping: {
                properties: {
                    good: {
                        description: 'A good string.',
                        examples: ['John Doe'],
                        title: 'String for Good',
                        type: 'string'
                    },
                    mediocre: {
                        default: 2.1,
                        description: 'A mediocre float.',
                        examples: [2.1],
                        maximum: 4,
                        minimum: 0.5,
                        title: 'Mediocre Float',
                        type: 'number'
                    },
                    bad: {
                        $ref: '#/$defs/Option',
                        default: 'Option 2',
                        description: 'A bad selection.',
                        examples: ['Option 1'],
                        title: 'Bad Selection'
                    }
                },
                required: ['good'],
                title: 'Mapping',
                type: 'object'
            },
            Option: {
                enum: ['Option 1', 'Option 2'],
                title: 'Option',
                type: 'string'
            }
        },
        properties: {
            bool_showcase: {
                description: 'A required boolean parameter.',
                examples: [true],
                title: 'Boolean Input',
                type: 'boolean'
            },
            int_showcase: {
                default: 3,
                description: 'An optional integer parameter.',
                examples: [3],
                exclusiveMaximum: 100,
                exclusiveMinimum: 0,
                title: 'Integer Input',
                type: 'integer'
            },
            float_showcase: {
                default: 2.1,
                description: 'An optional floating point parameter.',
                examples: [2.1],
                maximum: 4,
                minimum: 0.5,
                title: 'Float Input',
                type: 'number'
            },
            string_showcase: {
                default: 'John Doe',
                description: 'An optional string parameter.',
                examples: ['John Doe'],
                title: 'String Input',
                type: 'string'
            },
            date_showcase: {
                default: '2020-01-01',
                description: 'An optional date parameter.',
                examples: ['2020-01-01'],
                format: 'date',
                title: 'Date Input',
                type: 'string'
            },
            select_showcase: {
                $ref: '#/$defs/Option',
                default: 'Option 2',
                description: 'An optional selection parameter. The user can choose one of the available options.',
                examples: ['Option 2'],
                title: 'Selection Input'
            },
            select_multi_showcase: {
                default: ['Option 2'],
                description: 'An optional selection parameter. The user can choose multiple of the available options.',
                examples: [['Option 2']],
                items: {
                    $ref: '#/$defs/Option'
                },
                title: 'Multi-Selection Input',
                type: 'array',
                uniqueItems: true
            },
            mapping_showcase: {
                $ref: '#/$defs/Mapping',
                default: {
                    good: 'John Doe',
                    mediocre: 2.1,
                    bad: 'Option 2'
                },
                description:
                    'This input represents a custom grouping of input values. They will be shown together in the front-end and will get a dedicated title and description. You can use it e.g. to group input variables that correspond to the same aspect of your indicator.Alternatively it can be used as a mapping input where the user can define key->value pairs representing choices/options that values/results are mapped to. E.g. the user could be asked to provide a tier list for bikeable path categories.',
                examples: [
                    {
                        bad: 'Option 2',
                        good: 'John Doe',
                        mediocre: 2.1
                    }
                ],
                title: 'Grouping or Mapping Input'
            }
        },
        required: ['bool_showcase'],
        title: 'ComputeInput',
        type: 'object'
    }
}

const offlineBlueprintPlugin = { ...blueprintPlugin, online: false }

const hiWalkPlugin = {
    name: 'hiWalk',
    authors,
    version: '1.0.0',
    state: 'active',
    concerns: ['pedestrian'],
    teaser: null,
    purpose: 'Indicators for the perceived quality of walking along a street or within an area of interest.',
    methodology: 'The indicators are based on the OpenStreetMap database.',
    sources: [],
    assets: {
        icon: 'assets/walkability/1.0.0/ICON.jpeg'
    },
    id: 'hiwalk',
    operator_schema: {
        $defs: {
            NaturalnessIndex: {
                enum: ['NDVI', 'WATER', 'NATURALNESS'],
                title: 'NaturalnessIndex',
                type: 'string'
            },
            WalkabilityIndicators: {
                enum: ['Slope', 'Naturalness', 'Detour Factor'],
                title: 'WalkabilityIndicators',
                type: 'string'
            }
        },
        properties: {
            indicators_to_compute: {
                default: [],
                description:
                    'Computing these indicators for large areas may exceed the time limit for individual assessments in the Climate Action Navigator.',
                examples: [],
                items: {
                    $ref: '#/$defs/WalkabilityIndicators'
                },
                title: 'Optional indicators',
                type: 'array',
                uniqueItems: true
            },
            naturalness_index: {
                allOf: [
                    {
                        $ref: '#/$defs/NaturalnessIndex'
                    }
                ],
                default: 'NDVI',
                description:
                    'Choose NDVI to include only vegetation greenness, WATER to include only water bodies, and NATURALNESS to include both.',
                examples: ['NDVI'],
                title: 'What to include in naturalness calculation?'
            }
        },
        title: 'ComputeInputWalkability',
        type: 'object'
    },
    library_version: '6.0.2',
    online: true
}

export const mockPluginsList = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/plugin?lang=en`, {
        body: [blueprintWithoutSchema, hiWalkPlugin]
    }).as('getPlugins')
}

export const mockPluginsListWithoutBlueprint = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/plugin?lang=en`, {
        body: [hiWalkPlugin, offlineBlueprintPlugin]
    }).as('getPluginsWithoutBlueprint')
}

export const mockPluginBlueprint = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/plugin/plugin_blueprint?lang=en`, {
        body: blueprintPlugin
    }).as('getPluginBlueprint')
}

export const mockPluginShowcaseWithConstraints = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/plugin/plugin_showcase?lang=en`, {
        body: {
            name: 'Plugin Showcase',
            authors,
            state: 'active',
            concerns: ['ghg_emission'],
            teaser: 'A showcase to exhibit the full set of functionalities available on the CA Platform.',
            aoi_constraints: [
                [
                    {
                        constraint_type: 'AreaConstraint',
                        min_area: 0.1,
                        max_area: 10
                    },
                    {
                        constraint_type: 'CoveredByGeomConstraint',
                        description: 'Heidelberg',
                        geom: {
                            type: 'MultiPolygon',
                            coordinates: [
                                [
                                    [
                                        [8.38, 49.64],
                                        [8.92, 49.64],
                                        [8.92, 49.34],
                                        [8.38, 49.34],
                                        [8.38, 49.64]
                                    ]
                                ]
                            ]
                        }
                    }
                ]
            ],
            id: 'plugin_showcase',
            version: '0.4.0',
            repository: 'https://gitlab.heigit.org/climate-action/plugins/plugin-showcase',
            purpose:
                'The purpose of this plugin is to showcase the full set of functionalities available on the CA Platform.\n',
            methodology:
                'This plugin has no methodology except requesting 3rd party endpoints and forwarding their results. No logic is applied.\n',
            sources: [],
            assets: {
                icon: 'assets/plugin_showcase/latest/ICON.png'
            },
            operator_schema: {
                $defs: {},
                properties: {
                    bool_showcase: {
                        description: 'A boolean parameter.',
                        examples: [true],
                        title: 'Boolean Input',
                        type: 'boolean'
                    }
                },
                required: ['bool_showcase'],
                title: 'ComputeInput',
                type: 'object'
            },
            library_version: '7.4.0',
            language: 'en',
            online: true
        }
    }).as('getPluginShowcaseWithConstraints')
}

export const mockPluginBlueprintOffline = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/plugin/plugin_blueprint?lang=en`, {
        body: offlineBlueprintPlugin
    }).as('getPluginBlueprintOffline')
}

export const mockPluginBlueprintGerman = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/plugin/plugin_blueprint?lang=de`, {
        body: {
            ...blueprintWithoutSchema,
            operator_schema: {
                $defs: {},
                properties: {
                    bool_showcase: {
                        description: 'Ein erforderlicher boolescher Parameter.',
                        examples: [true],
                        title: 'Boolescher Input',
                        type: 'boolean'
                    }
                },
                required: ['bool_showcase'],
                title: 'ComputeInput',
                type: 'object'
            }
        }
    }).as('getPluginBlueprintGerman')
}

export const mockPluginHiWalk = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/plugin/hiwalk?lang=en`, {
        body: hiWalkPlugin
    }).as('getPluginHiWalk')
}

export const mockPluginBluePrintIcon = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/store/plugin_blueprint/icon`, {
        fixture: 'plugin_bp_icon.jpeg'
    }).as('getPluginBlueprintIcon')
}

export const mockPluginWalkabilitytIcon = () => {
    cy.intercept(`${cypressEnvironment.apiBasePath}/store/hiwalk/icon`, {
        fixture: 'plugin_walkability_icon.jpeg'
    }).as('getPluginWalkabilityIcon')
}
