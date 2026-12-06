const db = require('../models');

const resolveDistrictLocation = async (districtId) => {
  if (!districtId) return null;

  const district = await db.District.findByPk(districtId, {
    include: [{
      model: db.City,
      include: [{
        model: db.Region,
        include: [{
          model: db.Country,
          include: [{ model: db.Continent }],
        }],
      }],
    }],
  });

  if (!district) throw new Error('Selected district does not exist');

  const city = district.City;
  const region = city?.Region;
  const country = region?.Country;

  return {
    districtId: district.id,
    cityId: city?.id || district.cityId || null,
    regionId: region?.id || city?.regionId || null,
    countryId: country?.id || region?.countryId || null,
    continentId: country?.Continent?.id || country?.continentId || null,
    latitude: district.latitude || null,
    longitude: district.longitude || null,
  };
};

const ensureLocation = async (data, existingLocationId = null) => {
  const districtId = data.districtId;
  const hasAddressFields = districtId != null || data.address != null || data.latitude != null || data.longitude != null;
  if (!hasAddressFields && !existingLocationId) return existingLocationId;

  let values = {};
  if (districtId) {
    values = await resolveDistrictLocation(districtId);
  }

  if (data.address != null) values.address = data.address;
  if (data.latitude != null && data.latitude !== '') values.latitude = data.latitude;
  if (data.longitude != null && data.longitude !== '') values.longitude = data.longitude;

  let location;
  if (existingLocationId) {
    location = await db.Location.findByPk(existingLocationId);
    if (location) {
      await location.update(values);
      return location.id;
    }
  }

  if (Object.values(values).some((value) => value != null && value !== '')) {
    location = await db.Location.create(values);
    return location.id;
  }

  return existingLocationId;
};

module.exports = { resolveDistrictLocation, ensureLocation };
