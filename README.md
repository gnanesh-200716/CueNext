\# 🎬 CineMatch



A movie and TV recommendation web application that helps users discover movies and shows, view detailed information, watch trailers, and receive personalized recommendations.



\## 🚀 Features



\* 🎬 Browse movies and TV shows

\* 🔎 Search movies and TV shows

\* ⭐ View movie and TV ratings

\* 📖 View detailed movie information

\* 🎞️ Watch movie trailers

\* 🤖 ML-powered movie recommendations

\* ❤️ User watchlist

\* 👤 User authentication and profiles

\* 📺 TV show seasons and episode information

\* 🔥 Trending and popular content

\* 🎯 Genre-based movie discovery

\* 🐳 Dockerized frontend and backend



\## 🏗️ Architecture



```text

&#x20;                        CineMatch

&#x20;                            │

&#x20;             ┌──────────────┴──────────────┐

&#x20;             │                             │

&#x20;       React + Vite                   FastAPI

&#x20;        Frontend                     Backend API

&#x20;             │                             │

&#x20;             │                     ┌───────┴────────┐

&#x20;             │                     │                │

&#x20;             │                  TMDB API       ML Engine

&#x20;             │                                      │

&#x20;             │                              TF-IDF / Similarity

&#x20;             │                                      │

&#x20;             └────────────── API ───────────────────┘

```



\## 🛠️ Technologies Used



\### Frontend



\* React

\* Vite

\* JavaScript

\* CSS



\### Backend



\* Python

\* FastAPI

\* Uvicorn

\* Pandas



\### Machine Learning



\* Scikit-learn

\* TF-IDF

\* Cosine similarity

\* Movie feature-based recommendation



\### External API



\* TMDB API



\### DevOps



\* Docker

\* Docker Compose

\* Git

\* GitHub



\## 🤖 Recommendation System



CineMatch uses a content-based recommendation approach.



Movie information is converted into numerical feature representations using \*\*TF-IDF\*\*. Similarity between movies is then calculated using \*\*cosine similarity\*\*.



The recommendation pipeline is approximately:



```text

Movie Dataset

&#x20;    ↓

Data Preparation

&#x20;    ↓

Movie Features

&#x20;    ↓

TF-IDF Vectorization

&#x20;    ↓

Cosine Similarity

&#x20;    ↓

Find Similar Movies

&#x20;    ↓

Display Recommendations

```



This allows the system to recommend movies that are similar to the movie selected by the user.



\## 🐳 Docker



CineMatch uses Docker to provide consistent environments for the application services.



The project contains separate containers for the frontend and backend.



```text

Docker Compose

&#x20;     │

&#x20;     ├── Frontend Container

&#x20;     │      └── React + Vite

&#x20;     │

&#x20;     └── Backend Container

&#x20;            ├── FastAPI

&#x20;            ├── Python

&#x20;            ├── Pandas

&#x20;            ├── Scikit-learn

&#x20;            └── ML Engine

```



Docker Compose allows both services to be started together with a single command.



\## ▶️ Running the Project



\### Prerequisites



Install:



\* Docker Desktop

\* Git



\### Clone the repository



```bash

git clone https://github.com/Harishwaran018/CineMatch.git

cd CineMatch

```



\### Start CineMatch



```bash

docker compose up

```



After the containers start:



\*\*Frontend:\*\*



```text

http://localhost:5173

```



\*\*Backend API:\*\*



```text

http://localhost:8000

```



FastAPI documentation is available at:



```text

http://localhost:8000/docs

```



\### Stop CineMatch



Press:



```text

Ctrl + C

```



\## 📁 Project Structure



```text

CineMatch/

│

├── backend/

│   ├── data/

│   ├── services/

│   ├── tests/

│   ├── Dockerfile

│   ├── main.py

│   └── requirements.txt

│

├── frontend/

│   ├── public/

│   ├── src/

│   ├── Dockerfile

│   ├── package.json

│   └── vite.config.js

│

├── ml/

│   ├── data/

│   ├── src/

│   └── requirements.txt

│

├── compose.yaml

├── .gitignore

└── README.md

```



\## 🔐 Environment Variables



API credentials should be stored in environment variables and \*\*must not be committed to GitHub\*\*.



Create the required environment file locally and add your own TMDB API credentials.



Never publish API keys, passwords, or other secrets in the repository.



\## 🧪 Testing



The project contains testing and recommendation verification scripts for checking recommendation quality and similarity calculations.



\## 🎯 Project Goal



The goal of CineMatch is to combine a modern web interface, movie metadata, and machine-learning-based recommendations into a single application that makes movie discovery easier.



\## 👨‍💻 Author



\*\*Harishwaran\*\*



GitHub: https://github.com/Harishwaran018



\---



⭐ If you find this project interesting, consider giving the repository a star!



