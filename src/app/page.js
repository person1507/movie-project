async function callWatchlistApi() {
  let page = 1;
  let result = [];

  while (true) {
    const url = `https://api.themoviedb.org/3/account/${process.env.ACCOUNT_ID}/watchlist/movies?language=en-US&page=${page}&sort_by=created_at.asc`;
    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "accept": "application/json",
          "Authorization": `Bearer ${process.env.TMDB_API_KEY}`
        }
      });
      if (!response.ok) {
        throw new Error(`Response status: ${response.status}`);
      }
      const res = await response.json();
      result = result.concat(res.results);
      if (res.total_pages === page) {
        return result;
      } else {
        page++;
      }
    } catch (error) {
      console.error(error.message);
    }
  }
}

async function callApi(url) {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "accept": "application/json",
        "Authorization": `Bearer ${process.env.TMDB_API_KEY}`
      }
    });
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }
    const result = await response.json();
    return result;
  } catch (error) {
    console.error(error.message);
  }
}

async function getData() {
  const watchlist = await callWatchlistApi();

  const movielist = watchlist.map((x) => {
    return {
      id: x.id, 
      title: x.title
    };
  })

  for (let i = 0; i < movielist.length; i++) {
    const watchProviders = await callApi(`https://api.themoviedb.org/3/movie/${movielist[i].id}/watch/providers`);
    movielist[i].streaming = watchProviders.results.US;

    if (movielist[i].streaming.flatrate) {
      movielist[i].streaming.flatrate = [
        ...new Set(
          movielist[i].streaming.flatrate.map((x) => {
            if (x.provider_name === "Hulu" || x.provider_name === "HBO Max") {
              return x.provider_name
            } else if (x.provider_name === "Netflix" || x.provider_name === "Netflix Standard with Ads") {
              return "Netflix"
            } else if (x.provider_name === "Paramount Plus Essential") {
              return "Paramount+"
            } else if (x.provider_name.includes("Amazon Prime")) {
              return "Amazon Prime"
            } else if (x.provider_name === "Peacock Premium") {
              return "Peacock"
            }
          }).filter(Boolean)
        )
      ].join(", ");
    }
    if (movielist[i].streaming.free) {
      movielist[i].streaming.free = movielist[i].streaming.free.map((x) => {
        if (x.provider_name !== "Fawesome" && x.provider_name !== "Plex Channel") {
          return x.provider_name
        }
      }).filter(Boolean).join(", ");
    }
    if (movielist[i].streaming.ads) {
      movielist[i].streaming.ads = movielist[i].streaming.ads.map((x) => x.provider_name).join(", ");
    }
  }

  for (let i = 0; i < movielist.length; i++) {
    const details = await callApi(`https://api.themoviedb.org/3/movie/${movielist[i].id}?language=en-US`)
    const runtime = details.runtime;

    const hours = Math.floor(runtime / 60);
    const minutes = runtime % 60;
    movielist[i].runtime = `${hours}h ${minutes}m`;
  }

  return movielist;
}

export default async function Home() {
  const list = await getData();

  return (
    <table>
      <thead>
        <tr>
          <th>Movie</th>
          <th>Streaming</th>
          <th>Ads</th>
          <th>Free</th>
          <th>Runtime</th>
        </tr>
      </thead>
      <tbody>
        {list.map((x) => {
          return (
            <tr key={x.id}>
              <td>{x.title}</td>
              <td>{x.streaming.flatrate}</td>
              <td>{x.streaming.ads}</td>
              <td>{x.streaming.free}</td>
              <td>{x.runtime}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  );
}
