# COVID-19 Dashboard

The dashboard reads its analytics from the Spring Boot API and PostgreSQL. Start the backend with its database configured, then run the frontend:

```sh
npm install
npm run dev
```

The frontend uses `http://localhost:8080` for the API by default. Set `VITE_API_BASE_URL` to use a different backend address. Dashboard endpoints require signing in and use the same access-token flow as the rest of the app.

The analytics API reads the `day_wise` and `country_wise_latest` tables:

- `GET /api/dashboard/summary`
- `GET /api/dashboard/trends`
- `GET /api/dashboard/regions`
- `GET /api/dashboard/countries?page=0&size=10&search=&region=`
