export class CloudinaryStorage {
  constructor({ cloudinary, params }) {
    this.cloudinary = cloudinary;
    this.params = params;
  }

  _handleFile(req, file, done) {
    Promise.resolve(typeof this.params === "function" ? this.params(req, file) : this.params)
      .then((options) => {
        const stream = this.cloudinary.uploader.upload_stream(options, (error, result) => {
          if (error) return done(error);
          done(null, { path: result.secure_url, filename: result.public_id, size: result.bytes });
        });
        file.stream.pipe(stream);
      })
      .catch(done);
  }

  _removeFile(_req, file, done) {
    this.cloudinary.uploader.destroy(file.filename, done);
  }
}
