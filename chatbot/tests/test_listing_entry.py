import unittest

from barter_bot.listing.flow import starts_listing
from barter_bot.listing.draft import DraftStore, WRONG_ACCOUNT_AR


class ListingEntryTests(unittest.TestCase):
    def test_recognizes_english_and_arabic_listing_prompts(self):
        self.assertTrue(starts_listing("Could you CREATE A LISTING?"))
        self.assertTrue(starts_listing("إعلان جديد"))

    def test_does_not_treat_a_buyer_request_as_listing_creation(self):
        self.assertFalse(starts_listing("I want to buy some scrap metal"))

    def test_listing_draft_is_inaccessible_to_another_seller(self):
        store = DraftStore()
        draft = store.put("seller-1", {"title": "test listing"})

        found, reason = store.confirm(draft.draft_id, "seller-2", draft.token)

        self.assertIsNone(found)
        self.assertEqual(reason, WRONG_ACCOUNT_AR)


if __name__ == "__main__":
    unittest.main()
