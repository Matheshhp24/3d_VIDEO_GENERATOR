export default {
  "schemaVersion": "1.0",
  "title": "Postcards",
  "duration": 12,
  "fps": 30,
  "characters": [
    {
      "id": "sam",
      "preset": "explorer-female",
      "appearance": {
        "top": {
          "color": "#187975"
        }
      }
    },
    {
      "id": "max",
      "preset": "photographer-male",
      "appearance": {
        "top": {
          "color": "#ed6d44"
        }
      }
    }
  ],
  "props": [
    {
      "id": "water",
      "type": "waterBottle"
    },
    {
      "id": "kite",
      "type": "kite"
    }
  ],
  "environments": [
    {
      "id": "beach",
      "preset": "beach"
    },
    {
      "id": "forest",
      "preset": "forest"
    },
    {
      "id": "city",
      "preset": "city"
    },
    {
      "id": "space",
      "preset": "space"
    }
  ],
  "scenes": [
    {
      "start": 0,
      "end": 3,
      "environment": "beach",
      "actors": [
        {
          "character": "sam",
          "position": [
            -1,
            0,
            0
          ],
          "animation": "talk",
          "expression": "happy"
        },
        {
          "character": "max",
          "position": [
            1,
            0,
            0
          ],
          "animation": "wave",
          "expression": "happy"
        }
      ],
      "props": [
        {
          "prop": "kite",
          "position": [
            1.3,
            4.97,
            0
          ]
        }
      ],
      "cameras": [
        {
          "time": 0,
          "type": "wide",
          "target": [
            "sam",
            "max"
          ]
        }
      ],
      "events": [
        {
          "time": 1.2,
          "actor": "max",
          "action": "nod",
          "duration": 0.8
        }
      ],
      "captions": [
        {
          "start": 0.1,
          "end": 2.85,
          "text": "Where should we go next?"
        }
      ]
    },
    {
      "start": 3,
      "end": 6,
      "environment": "forest",
      "actors": [
        {
          "character": "sam",
          "position": [
            -1,
            0,
            0
          ],
          "animation": "idle",
          "expression": "happy"
        },
        {
          "character": "max",
          "position": [
            1,
            0,
            0
          ],
          "animation": "talk",
          "expression": "happy"
        }
      ],
      "props": [
        {
          "prop": "water",
          "holder": "sam"
        }
      ],
      "cameras": [
        {
          "time": 0,
          "type": "wide",
          "target": [
            "sam",
            "max"
          ]
        }
      ],
      "events": [
        {
          "time": 1.2,
          "actor": "max",
          "action": "nod",
          "duration": 0.8
        }
      ],
      "captions": [
        {
          "start": 0.1,
          "end": 2.85,
          "text": "Through the forest…"
        }
      ]
    },
    {
      "start": 6,
      "end": 9,
      "environment": "city",
      "actors": [
        {
          "character": "sam",
          "position": [
            -1,
            0,
            0
          ],
          "animation": "talk",
          "expression": "happy"
        },
        {
          "character": "max",
          "position": [
            1,
            0,
            0
          ],
          "animation": "think",
          "expression": "happy"
        }
      ],
      "props": [],
      "cameras": [
        {
          "time": 0,
          "type": "wide",
          "target": [
            "sam",
            "max"
          ]
        }
      ],
      "events": [
        {
          "time": 1.2,
          "actor": "max",
          "action": "nod",
          "duration": 0.8
        }
      ],
      "captions": [
        {
          "start": 0.1,
          "end": 2.85,
          "text": "Past the city lights…"
        }
      ]
    },
    {
      "start": 9,
      "end": 12,
      "environment": "space",
      "actors": [
        {
          "character": "sam",
          "position": [
            -1,
            0,
            0
          ],
          "animation": "happy",
          "expression": "happy"
        },
        {
          "character": "max",
          "position": [
            1,
            0,
            0
          ],
          "animation": "cheer",
          "expression": "happy"
        }
      ],
      "props": [],
      "cameras": [
        {
          "time": 0,
          "type": "wide",
          "target": [
            "sam",
            "max"
          ]
        }
      ],
      "events": [
        {
          "time": 1.2,
          "actor": "max",
          "action": "nod",
          "duration": 0.8
        }
      ],
      "captions": [
        {
          "start": 0.1,
          "end": 2.85,
          "text": "And all the way to the stars!"
        }
      ]
    }
  ]
};
