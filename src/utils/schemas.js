import * as yup from 'yup';

const blank = (v) => !v || !String(v).trim();

export const brightcoveSchema = yup.object({
  videoId: yup.string().default(''),
  playlistId: yup
    .string()
    .default('')
    .test('exclusive', 'Provide either a Video ID or a Playlist ID, not both', function (v) {
      return blank(v) || blank(this.parent.videoId);
    }),
});

export const SCHEMAS = { brightcove: brightcoveSchema };
