# Oracle Machine

A local desk for Rider–Waite–Smith tarot, Lenormand, the I Ching, and an Ifá study simulator. One engine casts all of them. The cartomant is the desk: pick a system, make a gesture, and read either from a configured model or from the texts stored with the objects.

The four built-in systems are data. A sandbox desk can add another method, choose which sampler the engine uses, and file its own objects and glosses.

## The mix

Each cast builds a 256-bit seed:

1. A short fetch of atmospheric bytes from [RANDOM.ORG](https://www.random.org/clients/http/api/), if it answers in time.
2. XOR with 32 bytes from the operating-system CSPRNG, folded with a high-resolution clock read.
3. XOR with a SHA-256 of the gesture (pointer timing and position, or taps) and, when the browser sent it, a browser CSPRNG sample on the hardware side.

If the atmospheric source is down, cached, or turned off, those bytes are zeros and drop out of the XOR. The receipt on the reading says which sources actually contributed. The seed is not stored. A short fingerprint is.

The seed keys a SHA-256 counter stream. Stretching does not add entropy. It only gives the samplers a long uniform string.

## No modulo bias

A raw byte has 256 values. A 78-card deck does not divide 256, so `byte % 78` makes the first 22 cards slightly more likely. The engine discards bytes at or above 234, the largest multiple of 78 that fits in a byte, and does the same for any other population (252 for a 36-card Lenormand deck). The surviving value is then used in a Fisher–Yates shuffle, so a deal is sampling without replacement.

## The casts

- **Tarot and Lenormand.** Equal probability, shuffled, dealt without replacement. Tarot reversals are a separate fair coin after the deal. Lenormand is not reversed on this desk.
- **I Ching.** Six lines from the bottom, not a random number from 1 to 64. Yarrow stalks: old yin 1/16, old yang 3/16, young yang 5/16, young yin 7/16. Three coins: old yin 1/8, old yang 1/8, young yang 3/8, young yin 3/8. Old lines change and open a relating hexagram. Old yin is the rare line in the stalk model, which is why the two methods are not interchangeable.
- **Ifá study simulator.** Eight fair bits, right column first, then the left: 16 principal patterns and 256 ordered pairs. Mark patterns follow the figures William Bascom recorded from Ilé-Ifẹ̀ informants. The single-mark = 1 mapping is a modern study convention. This module does not carry ẹsẹ Ifá, does not prescribe sacrifice, and is not a consecrated ikin or ọ̀pẹ̀lẹ̀.

Glosses for the cards and hexagrams were written for this machine. The tarot faces are Pamela Colman Smith's 1909 drawings. The I Ching glosses are not a translation of the Zhouyi.

## Run it

Docker, desk at [http://127.0.0.1:4173](http://127.0.0.1:4173):

```bash
docker compose up --build
```

With Ollama on the same network:

```bash
scripts/compose --profile ai up --build
scripts/compose exec ollama ollama pull llama3.2
```

`scripts/compose` runs `docker compose`. When `docker info` lists an NVIDIA GPU it also merges `docker-compose.gpu.yml`, which reserves every NVIDIA device for Ollama. The daemon lists that GPU only after the NVIDIA Container Toolkit is installed and configured (`nvidia-ctk runtime configure --runtime=docker`, then restart Docker). Until then Ollama stays on the CPU. Compose refuses a service that reserved a GPU the daemon cannot provide, so the GPU file is not part of the plain `docker compose` path. The next `up` through the script recreates the container on the GPU.

Then in Settings, turn the model on. The API reaches Ollama at `http://ollama:11434`. The model has to be pulled before a reading can use it. The desk is published on the machine's network address, port 4173. Another device on the same network opens that address. Mongo, the API port, and Ollama stay on localhost. The desk's nginx carries `/api` to the API container.

Local development needs MongoDB on `127.0.0.1:27017`. Compose publishes that port:

```bash
docker compose up mongo -d
npm install
npm test
npm run dev
```

The desk is at [http://127.0.0.1:5173](http://127.0.0.1:5173) and the API at [http://127.0.0.1:8787](http://127.0.0.1:8787). Inside Compose the API still listens on 8080; the host port is 8787 so it does not collide with other local services.

`npm test` checks the rejection cutoffs, the yarrow and coin ratios, King Wen geometry, the sixteen Odù patterns, and that the built-in corpus is complete.

To rebuild the four built-in desks from the seed, which replaces edits to those texts:

```bash
npm run reseed
```

Inside Compose:

```bash
docker compose exec api node apps/api/dist/reseed.js
```

`docker compose down -v` deletes readings, the sealed settings key, and the Ollama models.

## Models and keys

Settings can point at Ollama or any OpenAI-compatible chat endpoint. With no model turned on, a cast is read from the stored glosses. An API key is encrypted with AES-256-GCM. The key lives in `data/master.key`, or in `SETTINGS_SECRET` (64 hex characters) if you set it. The key is not returned to the browser.

## A new method

Sandbox → New method. Choose a sampler:

- Shuffled deck, for a population dealt without replacement.
- Weighted throws, for independent throws with integer weights.
- Yarrow or three coins, which use the King Wen table. File objects keyed by the 6-bit pattern, bottom line first (`111111`), to attach your own gloss. Without those objects the cast still names the hexagram.
- Binary figure, for a run of fair bits. File objects whose keys or bit patterns match each group.

Built-in casting rules stay put. Duplicate a desk when you want a variant, then change the sampler.
# oracle-machine
