import fs from 'fs';
import axios from 'axios';
import FormData from 'form-data';
const request = axios.create({
  baseURL: 'https://www.googleapis.com/'
});
const tokenRequest = axios.create({
  url: 'https://accounts.google.com/o/oauth2/token',
  method: 'POST'
});
const api = function () {
  const api = {
    chromewebstore: {
      auth: auth => {
        const context = api.chromewebstore;
        context._auth = auth;
      },
      items: {
        getRefreshToken: () => {
          return new Promise((resolve, reject) => {
            const context = api.chromewebstore;
            const {
              client_id,
              client_secret,
              refresh_token,
              code
            } = context._auth;
            if (refresh_token) {
              resolve(refresh_token);
            } else {
              tokenRequest({
                data: {
                  client_id,
                  client_secret,
                  code,
                  grant_type: 'authorization_code',
                  redirect_uri: 'urn:ietf:wg:oauth:2.0:oob'
                }
              }).then(res => {
                const {
                  refresh_token
                } = res.data;
                context._auth.refresh_token = refresh_token;
                resolve(refresh_token);
              }).catch(err => reject(err));
            }
          });
        },
        getAccessToken: () => {
          return new Promise((resolve, reject) => {
            const context = api.chromewebstore;
            if (!context._auth) {
              reject(new Error('Please call auth first!'));
              return;
            }
            const {
              client_id,
              client_secret,
              refresh_token,
              code
            } = context._auth;
            if (refresh_token) {
              request({
                url: '/oauth2/v4/token',
                method: 'POST',
                data: {
                  client_id,
                  client_secret,
                  refresh_token,
                  grant_type: 'refresh_token'
                }
              }).then(res => {
                resolve(res.data.access_token);
              }).catch(err => reject(err));
            } else {
              tokenRequest({
                data: {
                  client_id,
                  client_secret,
                  code,
                  grant_type: 'authorization_code',
                  redirect_uri: 'urn:ietf:wg:oauth:2.0:oob'
                }
              }).then(res => {
                const {
                  refresh_token,
                  access_token
                } = res.data;
                context._auth.refresh_token = refresh_token;
                resolve(access_token);
              }).catch(err => reject(err));
            }
          });
        }
      }
    }
  };
  api.chromewebstore.items.update = function (id, packagePath) {
    return new Promise((resolve, reject) => {
      this.getAccessToken().then(accessToken => {
        const fd = new FormData();
        fd.append('file', fs.createReadStream(packagePath));
        const headers = fd.getHeaders();
        headers.Authorization = `Bearer ${accessToken}`;
        return request({
          method: 'PUT',
          url: `/upload/chromewebstore/v1.1/items/${encodeURIComponent(id)}`,
          headers,
          data: fd,
          maxBodyLength: Infinity
        });
      }).then(res => resolve(res.data)).catch(err => reject(err));
    });
  };
  api.chromewebstore.items.publish = function (id) {
    return new Promise((resolve, reject) => {
      this.getAccessToken().then(accessToken => {
        const headers = {};
        headers.Authorization = `Bearer ${accessToken}`;
        request({
          method: 'POST',
          url: `/chromewebstore/v1.1/items/${encodeURIComponent(id)}/publish`,
          headers
        }).then(res => {
          resolve(res.data);
        }).catch(err => {
          reject(err);
        });
      }).catch(err => reject(err));
    });
  };
  return api;
}();
export default api.chromewebstore;