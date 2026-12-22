export const triangleGeometry = {
    type: 'MultiPolygon',
    coordinates: [
        [
            [
                [0.0, 0.0],
                [1.0, 0.0],
                [1.0, 1.0],
                [0.0, 0.0]
            ]
        ]
    ]
}

export const jinrongjieAoi = (name: string) => ({
    type: 'Feature',
    geometry: {
        type: 'MultiPolygon',
        coordinates: [
            [
                [
                    [116.3500629, 39.9222736],
                    [116.3505557, 39.9109802],
                    [116.3502807, 39.9081009],
                    [116.3503101, 39.9056782],
                    [116.3505186, 39.901277],
                    [116.3509736, 39.9004266],
                    [116.3518984, 39.8993272],
                    [116.3527821, 39.8986917],
                    [116.3540159, 39.8981715],
                    [116.3540312, 39.8978679],
                    [116.3681236, 39.8983514],
                    [116.3672525, 39.9226073],
                    [116.3500629, 39.9222736]
                ]
            ]
        ]
    },
    properties: {
        osm_id: -13210713,
        boundary: 'administrative',
        admin_level: 8,
        parents: [-15887483, -912940, -270056],
        name,
        local_name: name,
        name_en: null,
        id: 'uzyj1dj'
    }
})
