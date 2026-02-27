const express = require('express');
const axios = require('axios');
const router = express.Router();

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

// Helper: parse ISO 8601 duration to mm:ss
function parseDuration(isoDuration) {
  if (!isoDuration) return '0:00';
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '0:00';
  const hours = parseInt(match[1] || 0);
  const minutes = parseInt(match[2] || 0);
  const seconds = parseInt(match[3] || 0);
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// GET /api/search?q=query&type=video&maxResults=20
router.get('/search', async (req, res) => {
  try {
    const { q, type = 'video', maxResults = 20 } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Query parameter "q" is required' });
    }

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey || apiKey === 'YOUR_YOUTUBE_API_KEY_HERE') {
      // Return mock data if no API key
      return res.json(getMockData(q));
    }

    // Step 1: Search for videos
    const searchResponse = await axios.get(`${YOUTUBE_API_BASE}/search`, {
      params: {
        part: 'snippet',
        q: q,
        type: 'video',
        videoCategoryId: '10', // Music category
        maxResults: parseInt(maxResults),
        key: apiKey,
        safeSearch: 'none'
      }
    });

    const items = searchResponse.data.items || [];
    if (items.length === 0) {
      return res.json({ results: [] });
    }

    // Step 2: Fetch durations for all video IDs
    const videoIds = items.map(item => item.id.videoId).join(',');
    let durations = {};

    try {
      const videoResponse = await axios.get(`${YOUTUBE_API_BASE}/videos`, {
        params: {
          part: 'contentDetails,statistics',
          id: videoIds,
          key: apiKey
        }
      });

      videoResponse.data.items.forEach(video => {
        durations[video.id] = parseDuration(video.contentDetails?.duration);
      });
    } catch (durationError) {
      console.error('Duration fetch error:', durationError.message);
    }

    // Step 3: Format response
    const results = items.map(item => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
      thumbnailHigh: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url,
      publishedAt: item.snippet.publishedAt,
      duration: durations[item.id.videoId] || '0:00'
    }));

    res.json({ results, query: q, total: results.length });

  } catch (error) {
    console.error('YouTube API Error:', error.response?.data || error.message);
    
    if (error.response?.status === 403) {
      return res.status(403).json({ 
        error: 'YouTube API quota exceeded or invalid API key',
        results: getMockData(req.query.q).results
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch results',
      results: getMockData(req.query.q).results
    });
  }
});

// GET /api/trending - Get trending music
router.get('/trending', async (req, res) => {
  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey || apiKey === 'YOUR_YOUTUBE_API_KEY_HERE') {
      return res.json(getMockData('trending music').results);
    }

    const response = await axios.get(`${YOUTUBE_API_BASE}/videos`, {
      params: {
        part: 'snippet,contentDetails',
        chart: 'mostPopular',
        videoCategoryId: '10',
        maxResults: 20,
        key: apiKey
      }
    });

    const results = response.data.items.map(item => ({
      videoId: item.id,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails?.medium?.url,
      thumbnailHigh: item.snippet.thumbnails?.high?.url,
      duration: parseDuration(item.contentDetails?.duration)
    }));

    res.json({ results });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trending', results: [] });
  }
});

// Mock data for when API key is not configured
function getMockData(query) {
  const mockSongs = [
    {
      videoId: 'dQw4w9WgXcQ',
      title: 'Midnight City - M83',
      channelTitle: 'M83 Official',
      thumbnail: 'https://picsum.photos/seed/song1/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song1/480/270',
      duration: '4:03'
    },
    {
      videoId: 'CvBfHwUxHIk',
      title: 'Starboy - The Weeknd',
      channelTitle: 'TheWeekndVEVO',
      thumbnail: 'https://picsum.photos/seed/song2/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song2/480/270',
      duration: '3:50'
    },
    {
      videoId: '4NRXx6U8ABQ',
      title: 'Blinding Lights - The Weeknd',
      channelTitle: 'TheWeekndVEVO',
      thumbnail: 'https://picsum.photos/seed/song3/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song3/480/270',
      duration: '3:20'
    },
    {
      videoId: 'CBx4jZNbQys',
      title: 'Nightcall - Kavinsky',
      channelTitle: 'Kavinsky',
      thumbnail: 'https://picsum.photos/seed/song4/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song4/480/270',
      duration: '4:18'
    },
    {
      videoId: 'Ph5VxMKXvE4',
      title: 'Tech Noir - Gunship',
      channelTitle: 'Gunship',
      thumbnail: 'https://picsum.photos/seed/song5/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song5/480/270',
      duration: '4:57'
    },
    {
      videoId: 'aIdJpnS6qQU',
      title: 'Resonance - Home',
      channelTitle: 'Home',
      thumbnail: 'https://picsum.photos/seed/song6/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song6/480/270',
      duration: '3:32'
    },
    {
      videoId: 'uelHwf8o7_U',
      title: 'Save Your Tears - The Weeknd',
      channelTitle: 'TheWeekndVEVO',
      thumbnail: 'https://picsum.photos/seed/song7/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song7/480/270',
      duration: '3:35'
    },
    {
      videoId: 'YVkUvmDQ3HY',
      title: 'Midnight Echoes - The Weeknd',
      channelTitle: 'The Weeknd',
      thumbnail: 'https://picsum.photos/seed/song8/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song8/480/270',
      duration: '4:45'
    },
    {
      videoId: 'RgKAFK5djSk',
      title: 'Coastal Drive - Lana Del Rey',
      channelTitle: 'Lana Del Rey',
      thumbnail: 'https://picsum.photos/seed/song9/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song9/480/270',
      duration: '3:58'
    },
    {
      videoId: 'ktvTqknDobU',
      title: 'Neon Nights - Dua Lipa',
      channelTitle: 'Dua Lipa',
      thumbnail: 'https://picsum.photos/seed/song10/320/180',
      thumbnailHigh: 'https://picsum.photos/seed/song10/480/270',
      duration: '3:22'
    }
  ];

  return {
    results: mockSongs,
    query: query,
    total: mockSongs.length,
    mock: true
  };
}

module.exports = router;
