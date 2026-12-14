# StreamSphere Assessment 06 - Recommendation API

## Request
GET /v1/recommendations/me?limit=10

Authorization: Bearer <StreamSphere access token>

## Successful response
{
  "data": [
    {
      "content": {
        "id": "content-uuid",
        "title": "Example title",
        "category": "Documentary",
        "content_type": "documentary"
      },
      "score": 45.0,
      "reasons": [
        "Matches categories you have watched"
      ]
    }
  ],
  "meta": {
    "algorithm": "watch-history-category-and-recency-v1",
    "personalized": true,
    "candidateCount": 12,
    "returned": 1
  }
}

## Errors
- 401: missing, malformed, invalid, or expired access token.
- 422: invalid query parameter.
- 503: authentication or database configuration unavailable.

## Operational notes
The recommendation service shares the existing media-processing FastAPI
application and listens on port 18020 when started with run.py.
