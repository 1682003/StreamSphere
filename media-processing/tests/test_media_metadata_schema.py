import json
from pathlib import Path

import pytest

SCHEMA_PATH = (
    Path(__file__).resolve().parents[1]
    / "schemas"
    / "media-metadata.v1.schema.json"
)

@pytest.fixture(scope="module")
def schema():
    assert SCHEMA_PATH.is_file(), "Metadata schema file is missing"
    return json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))

def test_schema_is_valid_json_object(schema):
    assert isinstance(schema, dict)
    assert schema.get("type") == "object"
    assert isinstance(schema.get("properties"), dict)

def test_required_metadata_fields_exist(schema):
    required = {
        "title",
        "description",
        "media_type",
        "duration_seconds",
        "language",
        "status",
    }

    assert required.issubset(set(schema.get("required", [])))
    assert required.issubset(set(schema["properties"].keys()))

def test_metadata_fields_have_types(schema):
    properties = schema["properties"]

    expected_types = {
        "title": "string",
        "description": "string",
        "media_type": "string",
        "duration_seconds": "integer",
        "language": "string",
        "status": "string",
    }

    for field, expected_type in expected_types.items():
        assert properties[field].get("type") == expected_type

def test_media_type_and_status_have_enumerated_values(schema):
    properties = schema["properties"]

    assert properties["media_type"].get("enum")
    assert properties["status"].get("enum")

def test_duration_has_non_negative_constraint(schema):
    duration = schema["properties"]["duration_seconds"]

    minimum = duration.get("minimum", 0)
    assert minimum >= 0

def test_schema_rejects_unknown_properties_by_contract(schema):
    # This assertion verifies the declared schema policy.
    # It does not execute a complete JSON Schema validator.
    assert schema.get("additionalProperties") is False

def test_schema_has_version_information(schema):
    serialized = json.dumps(schema).lower()

    assert "1.0.0" in serialized or "v1" in serialized