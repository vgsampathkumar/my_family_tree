import type { FamilyKnowledgeGraph } from "./graphTypes";

// Clearly fictional demo dataset: every person below is invented for
// portfolio/demo use ("Sample" surname throughout). No real family data.
// Exercises: 3 gothrams, cross-gothram marriage bridges (red dashed),
// uncertain (dashed border) and deceased badges, an adopted edge
// (dotted), and a layout override. Validated with
// scripts/validate-graph.mjs (0 errors, 0 warnings).
export const sampleGraph: FamilyKnowledgeGraph = {
  "schema": "family-knowledge-graph/2",
  "title": "Sample Family Tree (fictional demo data)",
  "gotras": {
    "bharadwaja": {
      "name": "Bharadwaja",
      "tamil": "பரத்வாஜ",
      "color": "#2563eb"
    },
    "kashyapa": {
      "name": "Kashyapa",
      "tamil": "காசியப",
      "color": "#16a34a"
    },
    "gautama": {
      "name": "Gautama",
      "tamil": "கௌதம",
      "color": "#d97706"
    }
  },
  "trees": [
    {
      "id": "sample-bharadwaja",
      "name": "Sample Bharadwaja branch",
      "roots": [
        "a01"
      ]
    },
    {
      "id": "sample-kashyapa",
      "name": "Sample Kashyapa branch",
      "roots": [
        "b01"
      ]
    },
    {
      "id": "sample-gautama",
      "name": "Sample Gautama branch",
      "roots": [
        "c01"
      ]
    }
  ],
  "people": {
    "a01": {
      "id": "a01",
      "name": "Arunachalam Sample",
      "gender": "male",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "deceased": true,
      "dob": "1932",
      "placeOfBirth": "Sample Village",
      "notes": [
        "Fictional demo person."
      ]
    },
    "a02": {
      "id": "a02",
      "name": "Kamala Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "deceased": true,
      "dob": "1938"
    },
    "a03": {
      "id": "a03",
      "name": "Rajan Sample",
      "gender": "male",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1960"
    },
    "a04": {
      "id": "a04",
      "name": "Meena Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1963"
    },
    "a05": {
      "id": "a05",
      "name": "Suresh Sample",
      "gender": "male",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1966",
      "uncertain": true,
      "notes": [
        "Birth year from oral history; unconfirmed (demo)."
      ]
    },
    "a06": {
      "id": "a06",
      "name": "Divya Sample",
      "gender": "female",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1962"
    },
    "a07": {
      "id": "a07",
      "name": "Karthik Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1961"
    },
    "a08": {
      "id": "a08",
      "name": "Priya Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1968"
    },
    "a09": {
      "id": "a09",
      "name": "Anitha Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1988"
    },
    "a10": {
      "id": "a10",
      "name": "Vijay Sample",
      "gender": "male",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1991"
    },
    "a11": {
      "id": "a11",
      "name": "Kavitha Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1990"
    },
    "a12": {
      "id": "a12",
      "name": "Manoj Sample",
      "gender": "male",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1993"
    },
    "a13": {
      "id": "a13",
      "name": "Deepa Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1995"
    },
    "a14": {
      "id": "a14",
      "name": "Nikhil Sample",
      "gender": "male",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1987"
    },
    "a15": {
      "id": "a15",
      "name": "Shruti Sample",
      "gender": "female",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1992"
    },
    "a16": {
      "id": "a16",
      "name": "Rahul Sample",
      "gender": "male",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1989"
    },
    "a17": {
      "id": "a17",
      "name": "Aadhya Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "2016"
    },
    "a18": {
      "id": "a18",
      "name": "Advait Sample",
      "gender": "male",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "2019"
    },
    "a19": {
      "id": "a19",
      "name": "Ishaan Sample",
      "gender": "male",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "2020"
    },
    "a20": {
      "id": "a20",
      "name": "Myra Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "2018"
    },
    "b01": {
      "id": "b01",
      "name": "Narayanan Sample",
      "gender": "male",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "deceased": true,
      "dob": "1930"
    },
    "b02": {
      "id": "b02",
      "name": "Lakshmi Sample",
      "gender": "female",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "deceased": true,
      "dob": "1936"
    },
    "b03": {
      "id": "b03",
      "name": "Gopal Sample",
      "gender": "male",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1958"
    },
    "b04": {
      "id": "b04",
      "name": "Radha Sample",
      "gender": "female",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1961"
    },
    "b05": {
      "id": "b05",
      "name": "Anand Sample",
      "gender": "male",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1964",
      "uncertain": true
    },
    "b06": {
      "id": "b06",
      "name": "Vani Sample",
      "gender": "female",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1960"
    },
    "b07": {
      "id": "b07",
      "name": "Hari Sample",
      "gender": "male",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1963"
    },
    "b08": {
      "id": "b08",
      "name": "Sanjay Sample",
      "gender": "male",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1986"
    },
    "b09": {
      "id": "b09",
      "name": "Rekha Sample",
      "gender": "female",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1989"
    },
    "b10": {
      "id": "b10",
      "name": "Arjun Sample",
      "gender": "male",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1992"
    },
    "b11": {
      "id": "b11",
      "name": "Nila Sample",
      "gender": "female",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1994"
    },
    "b12": {
      "id": "b12",
      "name": "Tara Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1988"
    },
    "b13": {
      "id": "b13",
      "name": "Kavin Sample",
      "gender": "male",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "2015"
    },
    "b14": {
      "id": "b14",
      "name": "Diya Sample",
      "gender": "female",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "2017"
    },
    "b15": {
      "id": "b15",
      "name": "Ananya Sample",
      "gender": "female",
      "gotra": "kashyapa",
      "tree": "sample-kashyapa",
      "family": "sample-kashyapa",
      "dob": "1987"
    },
    "c01": {
      "id": "c01",
      "name": "Subramanian Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "deceased": true,
      "dob": "1928"
    },
    "c02": {
      "id": "c02",
      "name": "Parvathi Sample",
      "gender": "female",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "deceased": true,
      "dob": "1934"
    },
    "c03": {
      "id": "c03",
      "name": "Murali Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1957"
    },
    "c04": {
      "id": "c04",
      "name": "Geetha Sample",
      "gender": "female",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1960"
    },
    "c05": {
      "id": "c05",
      "name": "Ashok Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1965"
    },
    "c06": {
      "id": "c06",
      "name": "Chitra Sample",
      "gender": "female",
      "gotra": "bharadwaja",
      "tree": "sample-bharadwaja",
      "family": "sample-bharadwaja",
      "dob": "1959"
    },
    "c07": {
      "id": "c07",
      "name": "Balaji Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1962"
    },
    "c08": {
      "id": "c08",
      "name": "Varun Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1985"
    },
    "c09": {
      "id": "c09",
      "name": "Pooja Sample",
      "gender": "female",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1988"
    },
    "c10": {
      "id": "c10",
      "name": "Kiran Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1991"
    },
    "c11": {
      "id": "c11",
      "name": "Sowmya Sample",
      "gender": "female",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1996",
      "uncertain": true
    },
    "c12": {
      "id": "c12",
      "name": "Rohan Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1987"
    },
    "c13": {
      "id": "c13",
      "name": "Vihaan Sample",
      "gender": "male",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "2014"
    },
    "c14": {
      "id": "c14",
      "name": "Anika Sample",
      "gender": "female",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "2019"
    },
    "c15": {
      "id": "c15",
      "name": "Mala Sample",
      "gender": "female",
      "gotra": "gautama",
      "tree": "sample-gautama",
      "family": "sample-gautama",
      "dob": "1967"
    }
  },
  "unions": {
    "u-a1": {
      "id": "u-a1",
      "partners": [
        "a01",
        "a02"
      ],
      "husband": "a01",
      "wife": "a02",
      "children": [
        "a03",
        "a04",
        "a05"
      ],
      "lineage": "bharadwaja"
    },
    "u-a2": {
      "id": "u-a2",
      "partners": [
        "a03",
        "a06"
      ],
      "husband": "a03",
      "wife": "a06",
      "children": [
        "a09",
        "a10"
      ],
      "lineage": "bharadwaja"
    },
    "u-a3": {
      "id": "u-a3",
      "partners": [
        "a07",
        "a04"
      ],
      "husband": "a07",
      "wife": "a04",
      "children": [
        "a11",
        "a12"
      ],
      "lineage": "gautama"
    },
    "u-a4": {
      "id": "u-a4",
      "partners": [
        "a05",
        "a08"
      ],
      "husband": "a05",
      "wife": "a08",
      "children": [
        "a13"
      ],
      "lineage": "bharadwaja"
    },
    "u-a5": {
      "id": "u-a5",
      "partners": [
        "a14",
        "a09"
      ],
      "husband": "a14",
      "wife": "a09",
      "children": [
        "a17",
        "a18"
      ],
      "lineage": "kashyapa"
    },
    "u-a6": {
      "id": "u-a6",
      "partners": [
        "a10",
        "a15"
      ],
      "husband": "a10",
      "wife": "a15",
      "children": [
        "a19"
      ],
      "lineage": "bharadwaja"
    },
    "u-a7": {
      "id": "u-a7",
      "partners": [
        "a16",
        "a11"
      ],
      "husband": "a16",
      "wife": "a11",
      "children": [
        "a20"
      ],
      "lineage": "bharadwaja"
    },
    "u-b1": {
      "id": "u-b1",
      "partners": [
        "b01",
        "b02"
      ],
      "husband": "b01",
      "wife": "b02",
      "children": [
        "b03",
        "b04",
        "b05"
      ],
      "lineage": "kashyapa"
    },
    "u-b2": {
      "id": "u-b2",
      "partners": [
        "b03",
        "b06"
      ],
      "husband": "b03",
      "wife": "b06",
      "children": [
        "b08",
        "b09"
      ],
      "lineage": "kashyapa"
    },
    "u-b3": {
      "id": "u-b3",
      "partners": [
        "b07",
        "b04"
      ],
      "husband": "b07",
      "wife": "b04",
      "children": [
        "b10"
      ],
      "lineage": "kashyapa"
    },
    "u-b4": {
      "id": "u-b4",
      "partners": [
        "b05",
        "b12"
      ],
      "husband": "b05",
      "wife": "b12",
      "children": [
        "b11"
      ],
      "lineage": "kashyapa"
    },
    "u-b5": {
      "id": "u-b5",
      "partners": [
        "b08",
        "b15"
      ],
      "husband": "b08",
      "wife": "b15",
      "children": [
        "b13",
        "b14"
      ],
      "lineage": "kashyapa"
    },
    "u-c1": {
      "id": "u-c1",
      "partners": [
        "c01",
        "c02"
      ],
      "husband": "c01",
      "wife": "c02",
      "children": [
        "c03",
        "c04",
        "c05"
      ],
      "lineage": "gautama"
    },
    "u-c2": {
      "id": "u-c2",
      "partners": [
        "c03",
        "c06"
      ],
      "husband": "c03",
      "wife": "c06",
      "children": [
        "c08",
        "c09"
      ],
      "lineage": "gautama"
    },
    "u-c3": {
      "id": "u-c3",
      "partners": [
        "c07",
        "c04"
      ],
      "husband": "c07",
      "wife": "c04",
      "children": [
        "c10"
      ],
      "lineage": "gautama"
    },
    "u-c4": {
      "id": "u-c4",
      "partners": [
        "c05",
        "c15"
      ],
      "husband": "c05",
      "wife": "c15",
      "children": [
        "c11"
      ],
      "lineage": "gautama"
    },
    "u-c5": {
      "id": "u-c5",
      "partners": [
        "c12",
        "c09"
      ],
      "husband": "c12",
      "wife": "c09",
      "children": [
        "c13",
        "c14"
      ],
      "lineage": "gautama"
    }
  },
  "edges": [
    {
      "from": "a01",
      "to": "a02",
      "type": "spouse_of",
      "union": "u-a1"
    },
    {
      "from": "a02",
      "to": "a01",
      "type": "spouse_of",
      "union": "u-a1"
    },
    {
      "from": "a03",
      "to": "a01",
      "type": "child_of",
      "union": "u-a1"
    },
    {
      "from": "a03",
      "to": "a02",
      "type": "child_of",
      "union": "u-a1"
    },
    {
      "from": "a04",
      "to": "a01",
      "type": "child_of",
      "union": "u-a1"
    },
    {
      "from": "a04",
      "to": "a02",
      "type": "child_of",
      "union": "u-a1"
    },
    {
      "from": "a05",
      "to": "a01",
      "type": "child_of",
      "union": "u-a1"
    },
    {
      "from": "a05",
      "to": "a02",
      "type": "child_of",
      "union": "u-a1"
    },
    {
      "from": "a03",
      "to": "a06",
      "type": "spouse_of",
      "union": "u-a2"
    },
    {
      "from": "a06",
      "to": "a03",
      "type": "spouse_of",
      "union": "u-a2"
    },
    {
      "from": "a09",
      "to": "a03",
      "type": "child_of",
      "union": "u-a2"
    },
    {
      "from": "a09",
      "to": "a06",
      "type": "child_of",
      "union": "u-a2"
    },
    {
      "from": "a10",
      "to": "a03",
      "type": "child_of",
      "union": "u-a2"
    },
    {
      "from": "a10",
      "to": "a06",
      "type": "child_of",
      "union": "u-a2"
    },
    {
      "from": "a07",
      "to": "a04",
      "type": "spouse_of",
      "union": "u-a3"
    },
    {
      "from": "a04",
      "to": "a07",
      "type": "spouse_of",
      "union": "u-a3"
    },
    {
      "from": "a11",
      "to": "a07",
      "type": "child_of",
      "union": "u-a3"
    },
    {
      "from": "a11",
      "to": "a04",
      "type": "child_of",
      "union": "u-a3"
    },
    {
      "from": "a12",
      "to": "a07",
      "type": "child_of",
      "union": "u-a3"
    },
    {
      "from": "a12",
      "to": "a04",
      "type": "child_of",
      "union": "u-a3"
    },
    {
      "from": "a05",
      "to": "a08",
      "type": "spouse_of",
      "union": "u-a4"
    },
    {
      "from": "a08",
      "to": "a05",
      "type": "spouse_of",
      "union": "u-a4"
    },
    {
      "from": "a13",
      "to": "a05",
      "type": "child_of",
      "union": "u-a4",
      "adopted": true
    },
    {
      "from": "a13",
      "to": "a08",
      "type": "child_of",
      "union": "u-a4",
      "adopted": true
    },
    {
      "from": "a14",
      "to": "a09",
      "type": "spouse_of",
      "union": "u-a5"
    },
    {
      "from": "a09",
      "to": "a14",
      "type": "spouse_of",
      "union": "u-a5"
    },
    {
      "from": "a17",
      "to": "a14",
      "type": "child_of",
      "union": "u-a5"
    },
    {
      "from": "a17",
      "to": "a09",
      "type": "child_of",
      "union": "u-a5"
    },
    {
      "from": "a18",
      "to": "a14",
      "type": "child_of",
      "union": "u-a5"
    },
    {
      "from": "a18",
      "to": "a09",
      "type": "child_of",
      "union": "u-a5"
    },
    {
      "from": "a10",
      "to": "a15",
      "type": "spouse_of",
      "union": "u-a6"
    },
    {
      "from": "a15",
      "to": "a10",
      "type": "spouse_of",
      "union": "u-a6"
    },
    {
      "from": "a19",
      "to": "a10",
      "type": "child_of",
      "union": "u-a6"
    },
    {
      "from": "a19",
      "to": "a15",
      "type": "child_of",
      "union": "u-a6"
    },
    {
      "from": "a16",
      "to": "a11",
      "type": "spouse_of",
      "union": "u-a7"
    },
    {
      "from": "a11",
      "to": "a16",
      "type": "spouse_of",
      "union": "u-a7"
    },
    {
      "from": "a20",
      "to": "a16",
      "type": "child_of",
      "union": "u-a7"
    },
    {
      "from": "a20",
      "to": "a11",
      "type": "child_of",
      "union": "u-a7"
    },
    {
      "from": "b01",
      "to": "b02",
      "type": "spouse_of",
      "union": "u-b1"
    },
    {
      "from": "b02",
      "to": "b01",
      "type": "spouse_of",
      "union": "u-b1"
    },
    {
      "from": "b03",
      "to": "b01",
      "type": "child_of",
      "union": "u-b1"
    },
    {
      "from": "b03",
      "to": "b02",
      "type": "child_of",
      "union": "u-b1"
    },
    {
      "from": "b04",
      "to": "b01",
      "type": "child_of",
      "union": "u-b1"
    },
    {
      "from": "b04",
      "to": "b02",
      "type": "child_of",
      "union": "u-b1"
    },
    {
      "from": "b05",
      "to": "b01",
      "type": "child_of",
      "union": "u-b1"
    },
    {
      "from": "b05",
      "to": "b02",
      "type": "child_of",
      "union": "u-b1"
    },
    {
      "from": "b03",
      "to": "b06",
      "type": "spouse_of",
      "union": "u-b2"
    },
    {
      "from": "b06",
      "to": "b03",
      "type": "spouse_of",
      "union": "u-b2"
    },
    {
      "from": "b08",
      "to": "b03",
      "type": "child_of",
      "union": "u-b2"
    },
    {
      "from": "b08",
      "to": "b06",
      "type": "child_of",
      "union": "u-b2"
    },
    {
      "from": "b09",
      "to": "b03",
      "type": "child_of",
      "union": "u-b2"
    },
    {
      "from": "b09",
      "to": "b06",
      "type": "child_of",
      "union": "u-b2"
    },
    {
      "from": "b07",
      "to": "b04",
      "type": "spouse_of",
      "union": "u-b3"
    },
    {
      "from": "b04",
      "to": "b07",
      "type": "spouse_of",
      "union": "u-b3"
    },
    {
      "from": "b10",
      "to": "b07",
      "type": "child_of",
      "union": "u-b3"
    },
    {
      "from": "b10",
      "to": "b04",
      "type": "child_of",
      "union": "u-b3"
    },
    {
      "from": "b05",
      "to": "b12",
      "type": "spouse_of",
      "union": "u-b4"
    },
    {
      "from": "b12",
      "to": "b05",
      "type": "spouse_of",
      "union": "u-b4"
    },
    {
      "from": "b11",
      "to": "b05",
      "type": "child_of",
      "union": "u-b4"
    },
    {
      "from": "b11",
      "to": "b12",
      "type": "child_of",
      "union": "u-b4"
    },
    {
      "from": "b08",
      "to": "b15",
      "type": "spouse_of",
      "union": "u-b5"
    },
    {
      "from": "b15",
      "to": "b08",
      "type": "spouse_of",
      "union": "u-b5"
    },
    {
      "from": "b13",
      "to": "b08",
      "type": "child_of",
      "union": "u-b5"
    },
    {
      "from": "b13",
      "to": "b15",
      "type": "child_of",
      "union": "u-b5"
    },
    {
      "from": "b14",
      "to": "b08",
      "type": "child_of",
      "union": "u-b5"
    },
    {
      "from": "b14",
      "to": "b15",
      "type": "child_of",
      "union": "u-b5"
    },
    {
      "from": "c01",
      "to": "c02",
      "type": "spouse_of",
      "union": "u-c1"
    },
    {
      "from": "c02",
      "to": "c01",
      "type": "spouse_of",
      "union": "u-c1"
    },
    {
      "from": "c03",
      "to": "c01",
      "type": "child_of",
      "union": "u-c1"
    },
    {
      "from": "c03",
      "to": "c02",
      "type": "child_of",
      "union": "u-c1"
    },
    {
      "from": "c04",
      "to": "c01",
      "type": "child_of",
      "union": "u-c1"
    },
    {
      "from": "c04",
      "to": "c02",
      "type": "child_of",
      "union": "u-c1"
    },
    {
      "from": "c05",
      "to": "c01",
      "type": "child_of",
      "union": "u-c1"
    },
    {
      "from": "c05",
      "to": "c02",
      "type": "child_of",
      "union": "u-c1"
    },
    {
      "from": "c03",
      "to": "c06",
      "type": "spouse_of",
      "union": "u-c2"
    },
    {
      "from": "c06",
      "to": "c03",
      "type": "spouse_of",
      "union": "u-c2"
    },
    {
      "from": "c08",
      "to": "c03",
      "type": "child_of",
      "union": "u-c2"
    },
    {
      "from": "c08",
      "to": "c06",
      "type": "child_of",
      "union": "u-c2"
    },
    {
      "from": "c09",
      "to": "c03",
      "type": "child_of",
      "union": "u-c2"
    },
    {
      "from": "c09",
      "to": "c06",
      "type": "child_of",
      "union": "u-c2"
    },
    {
      "from": "c07",
      "to": "c04",
      "type": "spouse_of",
      "union": "u-c3"
    },
    {
      "from": "c04",
      "to": "c07",
      "type": "spouse_of",
      "union": "u-c3"
    },
    {
      "from": "c10",
      "to": "c07",
      "type": "child_of",
      "union": "u-c3"
    },
    {
      "from": "c10",
      "to": "c04",
      "type": "child_of",
      "union": "u-c3"
    },
    {
      "from": "c05",
      "to": "c15",
      "type": "spouse_of",
      "union": "u-c4"
    },
    {
      "from": "c15",
      "to": "c05",
      "type": "spouse_of",
      "union": "u-c4"
    },
    {
      "from": "c11",
      "to": "c05",
      "type": "child_of",
      "union": "u-c4"
    },
    {
      "from": "c11",
      "to": "c15",
      "type": "child_of",
      "union": "u-c4"
    },
    {
      "from": "c12",
      "to": "c09",
      "type": "spouse_of",
      "union": "u-c5"
    },
    {
      "from": "c09",
      "to": "c12",
      "type": "spouse_of",
      "union": "u-c5"
    },
    {
      "from": "c13",
      "to": "c12",
      "type": "child_of",
      "union": "u-c5"
    },
    {
      "from": "c13",
      "to": "c09",
      "type": "child_of",
      "union": "u-c5"
    },
    {
      "from": "c14",
      "to": "c12",
      "type": "child_of",
      "union": "u-c5"
    },
    {
      "from": "c14",
      "to": "c09",
      "type": "child_of",
      "union": "u-c5"
    }
  ],
  "crossFamilyMarriages": [
    {
      "union": "u-a2",
      "partners": [
        "a03",
        "a06"
      ],
      "names": [
        "Rajan Sample",
        "Divya Sample"
      ],
      "families": [
        "sample-bharadwaja",
        "sample-kashyapa"
      ]
    },
    {
      "union": "u-a3",
      "partners": [
        "a07",
        "a04"
      ],
      "names": [
        "Karthik Sample",
        "Meena Sample"
      ],
      "families": [
        "sample-gautama",
        "sample-bharadwaja"
      ]
    },
    {
      "union": "u-a5",
      "partners": [
        "a14",
        "a09"
      ],
      "names": [
        "Nikhil Sample",
        "Anitha Sample"
      ],
      "families": [
        "sample-kashyapa",
        "sample-bharadwaja"
      ]
    },
    {
      "union": "u-a6",
      "partners": [
        "a10",
        "a15"
      ],
      "names": [
        "Vijay Sample",
        "Shruti Sample"
      ],
      "families": [
        "sample-bharadwaja",
        "sample-gautama"
      ]
    },
    {
      "union": "u-b2",
      "partners": [
        "b03",
        "b06"
      ],
      "names": [
        "Gopal Sample",
        "Vani Sample"
      ],
      "families": [
        "sample-kashyapa",
        "sample-gautama"
      ]
    },
    {
      "union": "u-b4",
      "partners": [
        "b05",
        "b12"
      ],
      "names": [
        "Anand Sample",
        "Tara Sample"
      ],
      "families": [
        "sample-kashyapa",
        "sample-bharadwaja"
      ]
    },
    {
      "union": "u-c2",
      "partners": [
        "c03",
        "c06"
      ],
      "names": [
        "Murali Sample",
        "Chitra Sample"
      ],
      "families": [
        "sample-gautama",
        "sample-bharadwaja"
      ]
    }
  ],
  "layoutOverrides": {
    "a01": {
      "x": 0,
      "y": 0
    }
  },
  "layoutMode": "vertical"
};
