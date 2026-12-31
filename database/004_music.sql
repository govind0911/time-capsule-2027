-- Run after 003_photos.sql. YouTube only, with every link derived from the video ID.
alter table public.capsule_songs
  add constraint song_youtube check (provider = 'youtube' and provider_track_id ~ '^[A-Za-z0-9_-]{11}$'
    and external_url = 'https://www.youtube.com/watch?v=' || provider_track_id
    and artwork_url = 'https://i.ytimg.com/vi/' || provider_track_id || '/mqdefault.jpg'),
  add constraint song_text check (char_length(title) <= 200 and char_length(artist) <= 200);
